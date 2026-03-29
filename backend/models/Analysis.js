// models/Analysis.js
const mongoose = require('mongoose');

const AnalysisSchema = new mongoose.Schema({
  candidateName: String,
  jobDescription: String,
  analysisResults: {
    atsScore: Number,
    topStrengths: [String],
    mainImprovements: [String],
    performanceMetrics: {
      readabilityScore: Number,
      wordCount: Number,
      actionVerbsCount: Number
    },
    atsOptimization: {
      checklist: [{ item: String, passed: Boolean }],
      recommendedKeywords: [String]
    }
  },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Analysis', AnalysisSchema);