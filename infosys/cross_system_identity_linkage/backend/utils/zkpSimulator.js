// backend/utils/zkpSimulator.js
function generateZKP(matchFlag) {
  if (matchFlag) {
    return { proof: "SIMULATED-VALID-PROOF", confidence: "95%" };
  }
  return { proof: "SIMULATED-INVALID-PROOF", confidence: "12%" };
  
}

module.exports = { generateZKP };
