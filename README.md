# 🌿 NFT-Certified Upcycled Products

Welcome to a blockchain-powered platform that verifies the sustainable sourcing and manufacturing of upcycled products! Using the Stacks blockchain and Clarity smart contracts, this project tackles greenwashing in the eco-friendly consumer goods industry by providing transparent, immutable proof of sustainability. Creators can certify their upcycled items (like clothing from recycled materials or furniture from reclaimed wood) as NFTs, allowing buyers to trust the product's environmental claims.

## ✨ Features

🌍 Track sustainable material sourcing with verifiable hashes  
🔄 Log every step of the upcycling manufacturing process  
✅ Third-party certification for authenticity  
🖼️ Mint unique NFTs representing certified products  
💰 Integrated marketplace for buying/selling certified goods  
📊 Audit trails for full transparency  
🚫 Prevent fraudulent claims with duplicate checks  
🤝 Governance for community-driven sustainability standards  

## 🛠 How It Works

This project uses 8 Clarity smart contracts to create a decentralized ecosystem for upcycled product verification. Here's a breakdown:

### Smart Contracts Overview
1. **UserRegistry.clar**: Registers users (suppliers, manufacturers, certifiers, buyers) with roles and permissions. Ensures only verified entities can participate.
2. **MaterialSourcing.clar**: Logs hashes of sourced materials (e.g., recycled fabrics) with timestamps, origins, and sustainability proofs. Prevents tampering.
3. **ManufacturingTracker.clar**: Records each manufacturing step (e.g., cleaning, assembly) as immutable events, linked to material hashes.
4. **CertificationAuthority.clar**: Allows approved certifiers to validate processes and issue digital certificates tied to product IDs.
5. **NFTMinter.clar**: Mints SIP-009 compliant NFTs for certified products, embedding metadata like sourcing and manufacturing details.
6. **Marketplace.clar**: Enables listing, bidding, and trading of NFT-certified products with royalty splits for creators.
7. **AuditLog.clar**: Maintains a tamper-proof log of all actions across the system for public audits.
8. **Governance.clar**: A DAO-style contract for voting on sustainability criteria updates, using a utility token for proposals.

**For Suppliers**  
- Register via UserRegistry.  
- Submit material details (e.g., hash of recycling certificate) to MaterialSourcing.  
- Get a unique material ID for downstream use.  

**For Manufacturers**  
- Use registered materials from MaterialSourcing.  
- Log steps in ManufacturingTracker (e.g., "Assembly completed at timestamp X").  
- Request certification from CertificationAuthority.  

**For Certifiers**  
- Verify submitted data against real-world proofs.  
- Issue certificates that unlock NFT minting in NFTMinter.  

**For Buyers**  
- Browse certified NFTs on Marketplace.  
- Use AuditLog to verify a product's full history.  
- Purchase and transfer ownership securely.  

Boom! Buyers get genuine upcycled products with blockchain-backed trust, reducing waste and promoting circular economies.
