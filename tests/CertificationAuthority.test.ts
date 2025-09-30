import { describe, it, expect, beforeEach } from "vitest";
import { buffCV, stringUtf8CV, uintCV } from "@stacks/transactions";

const ERR_NOT_AUTHORIZED = 100;
const ERR_INVALID_PRODUCT_ID = 101;
const ERR_INVALID_MATERIAL_HASH = 102;
const ERR_INVALID_MANUFACTURING_HASH = 103;
const ERR_INVALID_CERTIFIER = 104;
const ERR_CERTIFICATE_ALREADY_ISSUED = 105;
const ERR_CERTIFICATE_NOT_FOUND = 106;
const ERR_INVALID_TIMESTAMP = 107;
const ERR_CERTIFIER_NOT_VERIFIED = 108;
const ERR_INVALID_STATUS = 109;
const ERR_INVALID_EXPIRY = 110;
const ERR_INVALID_SUSTAINABILITY_SCORE = 111;
const ERR_INVALID_CATEGORY = 112;
const ERR_INVALID_LOCATION = 113;
const ERR_INVALID_CURRENCY = 114;
const ERR_INVALID_MAX_CERTIFICATES = 123;
const ERR_INVALID_UPDATE_PARAM = 116;
const ERR_AUTHORITY_NOT_SET = 122;
const ERR_INVALID_GRACE_PERIOD = 118;
const ERR_INVALID_INTEREST_RATE = 119;
const ERR_INVALID_PENALTY = 120;
const ERR_INVALID_REVOKE_REASON = 127;
const ERR_ALREADY_REVOKED = 128;
const ERR_INVALID_MIN_SCORE = 124;
const ERR_INVALID_MAX_SCORE = 125;
const ERR_INVALID_RENEWAL_PERIOD = 126;

interface Certificate {
  productId: number;
  materialHash: Buffer;
  manufacturingHash: Buffer;
  certifier: string;
  timestamp: number;
  expiry: number;
  status: boolean;
  sustainabilityScore: number;
  category: string;
  location: string;
  currency: string;
  gracePeriod: number;
  interestRate: number;
  penalty: number;
}

interface CertificateRevocation {
  reason: string;
  timestamp: number;
  revoker: string;
}

interface CertificateUpdate {
  updateScore: number;
  updateExpiry: number;
  updateTimestamp: number;
  updater: string;
}

interface AuditLogEntry {
  action: string;
  timestamp: number;
  actor: string;
}

interface Result<T> {
  ok: boolean;
  value: T;
}

class CertificationAuthorityMock {
  state: {
    nextCertificateId: number;
    maxCertificates: number;
    certificationFee: number;
    authorityContract: string | null;
    minSustainabilityScore: number;
    maxSustainabilityScore: number;
    renewalPeriod: number;
    certifiers: Map<string, { verified: boolean; timestamp: number; score: number }>;
    certificates: Map<number, Certificate>;
    certificateRevocations: Map<number, CertificateRevocation>;
    certificateUpdates: Map<number, CertificateUpdate>;
    auditLogs: Map<number, AuditLogEntry[]>;
  } = {
    nextCertificateId: 0,
    maxCertificates: 10000,
    certificationFee: 500,
    authorityContract: null,
    minSustainabilityScore: 50,
    maxSustainabilityScore: 100,
    renewalPeriod: 365,
    certifiers: new Map(),
    certificates: new Map(),
    certificateRevocations: new Map(),
    certificateUpdates: new Map(),
    auditLogs: new Map(),
  };
  blockHeight: number = 0;
  caller: string = "ST1TEST";
  stxTransfers: Array<{ amount: number; from: string; to: string | null }> = [];

  constructor() {
    this.reset();
  }

  reset() {
    this.state = {
      nextCertificateId: 0,
      maxCertificates: 10000,
      certificationFee: 500,
      authorityContract: null,
      minSustainabilityScore: 50,
      maxSustainabilityScore: 100,
      renewalPeriod: 365,
      certifiers: new Map(),
      certificates: new Map(),
      certificateRevocations: new Map(),
      certificateUpdates: new Map(),
      auditLogs: new Map(),
    };
    this.blockHeight = 0;
    this.caller = "ST1TEST";
    this.stxTransfers = [];
  }

  setAuthorityContract(contractPrincipal: string): Result<boolean> {
    if (this.state.authorityContract !== null) {
      return { ok: false, value: false };
    }
    this.state.authorityContract = contractPrincipal;
    return { ok: true, value: true };
  }

  verifyCertifier(certifier: string): Result<boolean> {
    if (!this.state.authorityContract) return { ok: false, value: false };
    if (this.state.certifiers.has(certifier)) return { ok: false, value: false };
    this.state.certifiers.set(certifier, { verified: true, timestamp: this.blockHeight, score: 100 });
    return { ok: true, value: true };
  }

  issueCertificate(
    productId: number,
    materialHash: Buffer,
    manufacturingHash: Buffer,
    expiry: number,
    sustainabilityScore: number,
    category: string,
    location: string,
    currency: string,
    gracePeriod: number,
    interestRate: number,
    penalty: number
  ): Result<number> {
    if (this.state.nextCertificateId >= this.state.maxCertificates) return { ok: false, value: ERR_INVALID_MAX_CERTIFICATES };
    if (productId <= 0) return { ok: false, value: ERR_INVALID_PRODUCT_ID };
    if (materialHash.length !== 32) return { ok: false, value: ERR_INVALID_MATERIAL_HASH };
    if (manufacturingHash.length !== 32) return { ok: false, value: ERR_INVALID_MANUFACTURING_HASH };
    const certifierInfo = this.state.certifiers.get(this.caller);
    if (!certifierInfo || !certifierInfo.verified) return { ok: false, value: ERR_CERTIFIER_NOT_VERIFIED };
    if (expiry <= this.blockHeight) return { ok: false, value: ERR_INVALID_EXPIRY };
    if (sustainabilityScore < this.state.minSustainabilityScore || sustainabilityScore > this.state.maxSustainabilityScore) return { ok: false, value: ERR_INVALID_SUSTAINABILITY_SCORE };
    if (!["clothing", "furniture", "electronics"].includes(category)) return { ok: false, value: ERR_INVALID_CATEGORY };
    if (!location || location.length > 100) return { ok: false, value: ERR_INVALID_LOCATION };
    if (!["STX", "USD", "BTC"].includes(currency)) return { ok: false, value: ERR_INVALID_CURRENCY };
    if (gracePeriod > 30) return { ok: false, value: ERR_INVALID_GRACE_PERIOD };
    if (interestRate > 20) return { ok: false, value: ERR_INVALID_INTEREST_RATE };
    if (penalty > 100) return { ok: false, value: ERR_INVALID_PENALTY };
    if (!this.state.authorityContract) return { ok: false, value: ERR_AUTHORITY_NOT_SET };

    this.stxTransfers.push({ amount: this.state.certificationFee, from: this.caller, to: this.state.authorityContract });

    const id = this.state.nextCertificateId;
    const certificate: Certificate = {
      productId,
      materialHash,
      manufacturingHash,
      certifier: this.caller,
      timestamp: this.blockHeight,
      expiry,
      status: true,
      sustainabilityScore,
      category,
      location,
      currency,
      gracePeriod,
      interestRate,
      penalty,
    };
    this.state.certificates.set(id, certificate);
    this.state.auditLogs.set(id, [{ action: "issued", timestamp: this.blockHeight, actor: this.caller }]);
    this.state.nextCertificateId++;
    return { ok: true, value: id };
  }

  getCertificate(id: number): Certificate | null {
    return this.state.certificates.get(id) || null;
  }

  updateCertificate(id: number, updateScore: number, updateExpiry: number): Result<boolean> {
    const cert = this.state.certificates.get(id);
    if (!cert) return { ok: false, value: false };
    if (cert.certifier !== this.caller) return { ok: false, value: false };
    if (updateScore < this.state.minSustainabilityScore || updateScore > this.state.maxSustainabilityScore) return { ok: false, value: false };
    if (updateExpiry <= this.blockHeight) return { ok: false, value: false };

    const updated: Certificate = {
      ...cert,
      sustainabilityScore: updateScore,
      expiry: updateExpiry,
      timestamp: this.blockHeight,
    };
    this.state.certificates.set(id, updated);
    this.state.certificateUpdates.set(id, {
      updateScore,
      updateExpiry,
      updateTimestamp: this.blockHeight,
      updater: this.caller,
    });
    const currentLogs = this.state.auditLogs.get(id) || [];
    this.state.auditLogs.set(id, [...currentLogs, { action: "updated", timestamp: this.blockHeight, actor: this.caller }]);
    return { ok: true, value: true };
  }

  revokeCertificate(id: number, reason: string): Result<boolean> {
    const cert = this.state.certificates.get(id);
    if (!cert) return { ok: false, value: false };
    if (cert.certifier !== this.caller) return { ok: false, value: false };
    if (!cert.status) return { ok: false, value: false };
    if (!reason || reason.length > 200) return { ok: false, value: ERR_INVALID_REVOKE_REASON };

    const updated: Certificate = { ...cert, status: false };
    this.state.certificates.set(id, updated);
    this.state.certificateRevocations.set(id, { reason, timestamp: this.blockHeight, revoker: this.caller });
    const currentLogs = this.state.auditLogs.get(id) || [];
    this.state.auditLogs.set(id, [...currentLogs, { action: "revoked", timestamp: this.blockHeight, actor: this.caller }]);
    return { ok: true, value: true };
  }

  renewCertificate(id: number): Result<boolean> {
    const cert = this.state.certificates.get(id);
    if (!cert) return { ok: false, value: false };
    if (cert.certifier !== this.caller) return { ok: false, value: false };
    if (!cert.status) return { ok: false, value: false };

    const newExpiry = cert.expiry + this.state.renewalPeriod;
    if (newExpiry <= this.blockHeight) return { ok: false, value: false };

    const updated: Certificate = { ...cert, expiry: newExpiry, timestamp: this.blockHeight };
    this.state.certificates.set(id, updated);
    const currentLogs = this.state.auditLogs.get(id) || [];
    this.state.auditLogs.set(id, [...currentLogs, { action: "renewed", timestamp: this.blockHeight, actor: this.caller }]);
    return { ok: true, value: true };
  }

  setMinSustainabilityScore(newMin: number): Result<boolean> {
    if (!this.state.authorityContract) return { ok: false, value: false };
    if (newMin > this.state.maxSustainabilityScore) return { ok: false, value: false };
    this.state.minSustainabilityScore = newMin;
    return { ok: true, value: true };
  }

  setMaxSustainabilityScore(newMax: number): Result<boolean> {
    if (!this.state.authorityContract) return { ok: false, value: false };
    if (newMax < this.state.minSustainabilityScore) return { ok: false, value: false };
    this.state.maxSustainabilityScore = newMax;
    return { ok: true, value: true };
  }

  setRenewalPeriod(newPeriod: number): Result<boolean> {
    if (!this.state.authorityContract) return { ok: false, value: false };
    if (newPeriod <= 0) return { ok: false, value: false };
    this.state.renewalPeriod = newPeriod;
    return { ok: true, value: true };
  }

  setCertificationFee(newFee: number): Result<boolean> {
    if (!this.state.authorityContract) return { ok: false, value: false };
    this.state.certificationFee = newFee;
    return { ok: true, value: true };
  }

  getCertificateCount(): Result<number> {
    return { ok: true, value: this.state.nextCertificateId };
  }

  checkCertificateValidity(id: number): Result<boolean> {
    const cert = this.state.certificates.get(id);
    if (!cert) return { ok: false, value: false };
    return { ok: true, value: cert.status && this.blockHeight <= cert.expiry };
  }
}

describe("CertificationAuthority", () => {
  let contract: CertificationAuthorityMock;

  beforeEach(() => {
    contract = new CertificationAuthorityMock();
    contract.reset();
  });

  it("sets authority contract successfully", () => {
    const result = contract.setAuthorityContract("ST2TEST");
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.authorityContract).toBe("ST2TEST");
  });

  it("verifies certifier successfully", () => {
    contract.setAuthorityContract("ST2TEST");
    const result = contract.verifyCertifier("ST1TEST");
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    const info = contract.state.certifiers.get("ST1TEST");
    expect(info?.verified).toBe(true);
  });

  it("issues certificate successfully", () => {
    contract.setAuthorityContract("ST2TEST");
    contract.verifyCertifier("ST1TEST");
    const materialHash = Buffer.alloc(32);
    const manufacturingHash = Buffer.alloc(32);
    const result = contract.issueCertificate(
      1,
      materialHash,
      manufacturingHash,
      100,
      75,
      "clothing",
      "FactoryA",
      "STX",
      10,
      5,
      20
    );
    expect(result.ok).toBe(true);
    expect(result.value).toBe(0);
    const cert = contract.getCertificate(0);
    expect(cert?.productId).toBe(1);
    expect(cert?.sustainabilityScore).toBe(75);
    expect(cert?.category).toBe("clothing");
    expect(contract.stxTransfers).toEqual([{ amount: 500, from: "ST1TEST", to: "ST2TEST" }]);
    const logs = contract.state.auditLogs.get(0);
    expect(logs?.[0].action).toBe("issued");
  });

  it("rejects issue with invalid score", () => {
    contract.setAuthorityContract("ST2TEST");
    contract.verifyCertifier("ST1TEST");
    const materialHash = Buffer.alloc(32);
    const manufacturingHash = Buffer.alloc(32);
    const result = contract.issueCertificate(
      1,
      materialHash,
      manufacturingHash,
      100,
      40,
      "clothing",
      "FactoryA",
      "STX",
      10,
      5,
      20
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_SUSTAINABILITY_SCORE);
  });

  it("updates certificate successfully", () => {
    contract.setAuthorityContract("ST2TEST");
    contract.verifyCertifier("ST1TEST");
    const materialHash = Buffer.alloc(32);
    const manufacturingHash = Buffer.alloc(32);
    contract.issueCertificate(
      1,
      materialHash,
      manufacturingHash,
      100,
      75,
      "clothing",
      "FactoryA",
      "STX",
      10,
      5,
      20
    );
    const result = contract.updateCertificate(0, 80, 150);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    const cert = contract.getCertificate(0);
    expect(cert?.sustainabilityScore).toBe(80);
    expect(cert?.expiry).toBe(150);
    const update = contract.state.certificateUpdates.get(0);
    expect(update?.updateScore).toBe(80);
    const logs = contract.state.auditLogs.get(0);
    expect(logs?.[1].action).toBe("updated");
  });

  it("rejects update by non-certifier", () => {
    contract.setAuthorityContract("ST2TEST");
    contract.verifyCertifier("ST1TEST");
    const materialHash = Buffer.alloc(32);
    const manufacturingHash = Buffer.alloc(32);
    contract.issueCertificate(
      1,
      materialHash,
      manufacturingHash,
      100,
      75,
      "clothing",
      "FactoryA",
      "STX",
      10,
      5,
      20
    );
    contract.caller = "ST3FAKE";
    const result = contract.updateCertificate(0, 80, 150);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it("revokes certificate successfully", () => {
    contract.setAuthorityContract("ST2TEST");
    contract.verifyCertifier("ST1TEST");
    const materialHash = Buffer.alloc(32);
    const manufacturingHash = Buffer.alloc(32);
    contract.issueCertificate(
      1,
      materialHash,
      manufacturingHash,
      100,
      75,
      "clothing",
      "FactoryA",
      "STX",
      10,
      5,
      20
    );
    const result = contract.revokeCertificate(0, "Invalid data");
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    const cert = contract.getCertificate(0);
    expect(cert?.status).toBe(false);
    const revocation = contract.state.certificateRevocations.get(0);
    expect(revocation?.reason).toBe("Invalid data");
    const logs = contract.state.auditLogs.get(0);
    expect(logs?.[1].action).toBe("revoked");
  });

  it("rejects revoke if already revoked", () => {
    contract.setAuthorityContract("ST2TEST");
    contract.verifyCertifier("ST1TEST");
    const materialHash = Buffer.alloc(32);
    const manufacturingHash = Buffer.alloc(32);
    contract.issueCertificate(
      1,
      materialHash,
      manufacturingHash,
      100,
      75,
      "clothing",
      "FactoryA",
      "STX",
      10,
      5,
      20
    );
    contract.revokeCertificate(0, "Invalid data");
    const result = contract.revokeCertificate(0, "Another reason");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it("renews certificate successfully", () => {
    contract.setAuthorityContract("ST2TEST");
    contract.verifyCertifier("ST1TEST");
    const materialHash = Buffer.alloc(32);
    const manufacturingHash = Buffer.alloc(32);
    contract.issueCertificate(
      1,
      materialHash,
      manufacturingHash,
      100,
      75,
      "clothing",
      "FactoryA",
      "STX",
      10,
      5,
      20
    );
    const result = contract.renewCertificate(0);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    const cert = contract.getCertificate(0);
    expect(cert?.expiry).toBe(100 + 365);
    const logs = contract.state.auditLogs.get(0);
    expect(logs?.[1].action).toBe("renewed");
  });

  it("sets min sustainability score successfully", () => {
    contract.setAuthorityContract("ST2TEST");
    const result = contract.setMinSustainabilityScore(60);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.minSustainabilityScore).toBe(60);
  });

  it("rejects invalid min score", () => {
    contract.setAuthorityContract("ST2TEST");
    const result = contract.setMinSustainabilityScore(110);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it("sets max sustainability score successfully", () => {
    contract.setAuthorityContract("ST2TEST");
    const result = contract.setMaxSustainabilityScore(95);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.maxSustainabilityScore).toBe(95);
  });

  it("rejects invalid max score", () => {
    contract.setAuthorityContract("ST2TEST");
    const result = contract.setMaxSustainabilityScore(40);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it("sets renewal period successfully", () => {
    contract.setAuthorityContract("ST2TEST");
    const result = contract.setRenewalPeriod(180);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.renewalPeriod).toBe(180);
  });

  it("rejects invalid renewal period", () => {
    contract.setAuthorityContract("ST2TEST");
    const result = contract.setRenewalPeriod(0);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it("sets certification fee successfully", () => {
    contract.setAuthorityContract("ST2TEST");
    const result = contract.setCertificationFee(1000);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.certificationFee).toBe(1000);
  });

  it("gets certificate count correctly", () => {
    contract.setAuthorityContract("ST2TEST");
    contract.verifyCertifier("ST1TEST");
    const materialHash = Buffer.alloc(32);
    const manufacturingHash = Buffer.alloc(32);
    contract.issueCertificate(
      1,
      materialHash,
      manufacturingHash,
      100,
      75,
      "clothing",
      "FactoryA",
      "STX",
      10,
      5,
      20
    );
    contract.issueCertificate(
      2,
      materialHash,
      manufacturingHash,
      200,
      80,
      "furniture",
      "FactoryB",
      "USD",
      15,
      10,
      30
    );
    const result = contract.getCertificateCount();
    expect(result.ok).toBe(true);
    expect(result.value).toBe(2);
  });

  it("checks certificate validity correctly", () => {
    contract.setAuthorityContract("ST2TEST");
    contract.verifyCertifier("ST1TEST");
    const materialHash = Buffer.alloc(32);
    const manufacturingHash = Buffer.alloc(32);
    contract.issueCertificate(
      1,
      materialHash,
      manufacturingHash,
      100,
      75,
      "clothing",
      "FactoryA",
      "STX",
      10,
      5,
      20
    );
    let result = contract.checkCertificateValidity(0);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    contract.blockHeight = 101;
    result = contract.checkCertificateValidity(0);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(false);
  });

  it("rejects issue with invalid category", () => {
    contract.setAuthorityContract("ST2TEST");
    contract.verifyCertifier("ST1TEST");
    const materialHash = Buffer.alloc(32);
    const manufacturingHash = Buffer.alloc(32);
    const result = contract.issueCertificate(
      1,
      materialHash,
      manufacturingHash,
      100,
      75,
      "invalid",
      "FactoryA",
      "STX",
      10,
      5,
      20
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_CATEGORY);
  });

  it("rejects issue with max certificates exceeded", () => {
    contract.setAuthorityContract("ST2TEST");
    contract.verifyCertifier("ST1TEST");
    contract.state.maxCertificates = 1;
    const materialHash = Buffer.alloc(32);
    const manufacturingHash = Buffer.alloc(32);
    contract.issueCertificate(
      1,
      materialHash,
      manufacturingHash,
      100,
      75,
      "clothing",
      "FactoryA",
      "STX",
      10,
      5,
      20
    );
    const result = contract.issueCertificate(
      2,
      materialHash,
      manufacturingHash,
      200,
      80,
      "furniture",
      "FactoryB",
      "USD",
      15,
      10,
      30
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_MAX_CERTIFICATES);
  });
});