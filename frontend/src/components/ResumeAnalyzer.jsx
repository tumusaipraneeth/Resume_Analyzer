// src/components/ResumeAnalyzer.jsx
import React, { useState } from 'react';
import axios from 'axios';
import html2pdf from 'html2pdf.js'; // 1. Imported the new library

export default function ResumeAnalyzer() {
  const [file, setFile] = useState(null);
  const [jd, setJd] = useState('');
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleAnalyze = async () => {
    setLoading(true);
    setError('');
    const formData = new FormData();
    formData.append('resume', file);
    formData.append('jobDescription', jd);

    try {
      const response = await axios.post('http://localhost:5000/api/analyze', formData);
      setResults(response.data);
    } catch (err) {
      console.error("Error analyzing resume", err);
      setError('Failed to analyze resume. Make sure the backend and Python script are running.');
    }
    setLoading(false);
  };

  // 2. Function to handle the PDF generation
  const handleDownloadPDF = () => {
    // Tell it to specifically capture the div with the ID 'pdf-report'
    const element = document.getElementById('pdf-report'); 
    
    const opt = {
      margin:       0.2,
      filename:     'Resume-Analysis-Report.pdf',
      image:        { type: 'jpeg', quality: 0.98 },
      // Force the dark background color so the PDF doesn't look weird
      html2canvas:  { scale: 2, useCORS: true, backgroundColor: '#111827' }, 
      jsPDF:        { unit: 'in', format: 'letter', orientation: 'portrait' }
    };

    html2pdf().set(opt).from(element).save();
  };

  return (
    <div className="min-h-screen bg-custom-gradient flex items-center justify-center p-4 font-sans">
      
      <div className="bg-darkCard p-8 md:p-10 rounded-3xl shadow-2xl w-full max-w-5xl text-white border border-gray-800 my-8">
        
        {/* Header Section */}
        <h1 className="text-4xl font-light mb-2 text-center text-vibrantCyan tracking-wide">
          AI Resume Analyzer
        </h1>
        <p className="text-gray-400 text-center mb-10 text-sm md:text-base">
          Upload your PDF resume and get instant AI feedback
        </p>
        
        {/* Input Section (Only show if no results yet) */}
        {!results && (
          <div className="max-w-2xl mx-auto transition-all duration-500">
            {error && <div className="bg-red-900/50 border border-red-500 text-red-200 p-4 rounded-xl mb-6">{error}</div>}
            
            <div className="border-2 border-dashed border-gray-700 rounded-2xl p-10 text-center mb-6 bg-gray-900/30 hover:bg-gray-900/50 transition-colors">
              <div className="w-16 h-16 mx-auto mb-4 bg-gray-800 rounded-full flex items-center justify-center text-2xl">
                📄
              </div>
              <h2 className="text-xl font-medium mb-2">Upload Your Resume</h2>
              <p className="text-gray-500 mb-6 text-sm">PDF files only • Get instant analysis</p>
              
              <input 
                type="file" 
                accept="application/pdf" 
                onChange={(e) => setFile(e.target.files[0])} 
                className="hidden" 
                id="resumeUpload"
              />
              <label 
                htmlFor="resumeUpload" 
                className="bg-vibrantCyan text-black px-8 py-3 rounded-full font-semibold cursor-pointer hover:bg-white transition-colors inline-block"
              >
                {file ? file.name : 'Choose PDF File'}
              </label>
            </div>

            <textarea 
              placeholder="Paste Job Description Here..." 
              rows="4" 
              value={jd} 
              onChange={(e) => setJd(e.target.value)}
              className="border border-gray-700 bg-gray-900/50 p-4 w-full rounded-2xl mb-6 text-white placeholder-gray-600 focus:outline-none focus:border-vibrantCyan transition-colors"
            />
            
            <button 
              onClick={handleAnalyze} 
              disabled={!file || !jd || loading}
              className="w-full bg-vibrantBlue text-white p-4 rounded-2xl font-bold text-lg disabled:bg-gray-800 disabled:text-gray-500 transition-colors"
            >
              {loading ? 'Analyzing Application...' : 'Analyze Resume'}
            </button>
          </div>
        )}

        {/* RESULTS DASHBOARD */}
        {results && (
          <div className="space-y-6 animate-fade-in">
            
            {/* 3. The New Navigation Bar with Download Button */}
            <div className="flex flex-col sm:flex-row justify-between items-center mb-8 gap-4">
              <h2 className="text-2xl font-semibold">Analysis Dashboard</h2>
              <div className="flex gap-3">
                <button 
                  onClick={handleDownloadPDF} 
                  className="bg-gray-800 hover:bg-gray-700 border border-gray-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
                >
                  <span>⬇️</span> Download Report
                </button>
                <button 
                  onClick={() => setResults(null)} 
                  className="bg-transparent hover:bg-gray-800 text-gray-300 px-4 py-2 rounded-lg text-sm transition-colors"
                >
                  ← Analyze Another
                </button>
              </div>
            </div>

            {/* We wrap the visual results in a div with the ID 'pdf-report' so the library knows what to capture */}
            <div id="pdf-report" className="space-y-6 p-2">
              
              {/* Top Strengths & Improvements Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-[#062c1b]/40 border border-[#0f5132] rounded-2xl p-6">
                  <h3 className="text-[#34d399] font-bold mb-4 flex items-center gap-2 uppercase text-sm tracking-wider">
                    <span>✨</span> Top Strengths
                  </h3>
                  <ul className="space-y-3">
                    {results.analysisResults.topStrengths.map((str, i) => (
                      <li key={i} className="flex gap-3 text-sm text-gray-200">
                        <span className="text-[#34d399] mt-0.5">•</span> 
                        <span>{str}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="bg-[#3b1212]/40 border border-[#7f1d1d] rounded-2xl p-6">
                  <h3 className="text-[#f87171] font-bold mb-4 flex items-center gap-2 uppercase text-sm tracking-wider">
                    <span>⚠️</span> Main Improvements
                  </h3>
                  <ul className="space-y-3">
                    {results.analysisResults.mainImprovements.map((imp, i) => (
                      <li key={i} className="flex gap-3 text-sm text-gray-200">
                        <span className="text-[#f87171] mt-0.5">•</span> 
                        <span>{imp}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Executive Summary Card */}
              <div className="bg-[#1e1b4b]/40 border border-[#3730a3] rounded-2xl p-6">
                <h3 className="text-[#818cf8] font-bold mb-3 flex items-center gap-2 uppercase text-sm tracking-wider">
                  <span>📄</span> Executive Summary
                </h3>
                <p className="text-gray-300 text-sm leading-relaxed">
                  Based on our analysis, this resume scores a <strong className="text-white">{results.analysisResults.atsScore}%</strong> match with the provided job description. 
                  {results.analysisResults.atsScore > 70 
                    ? " It is highly robust, effectively showcasing technical skills and achievements. To achieve a perfect score, focus on incorporating the missing keywords below."
                    : " While it has foundational elements, it requires significant tailoring. Focus on adding more action verbs, quantifiable metrics, and heavily integrating the missing keywords from the job description to improve ATS compatibility."}
                </p>
              </div>

              {/* Performance Metrics Card */}
              <div className="bg-[#111827] border border-gray-800 rounded-2xl p-6">
                <h3 className="text-white font-bold mb-6 flex items-center gap-2 uppercase text-sm tracking-wider">
                  <span>📊</span> Performance Metrics
                </h3>
                
                <div className="space-y-5">
                  <div>
                    <div className="flex justify-between mb-1.5">
                      <span className="text-sm font-medium text-gray-300 flex items-center gap-2">🎯 Overall ATS Match</span>
                      <span className="text-sm font-medium text-gray-400">{results.analysisResults.atsScore}/100</span>
                    </div>
                    <div className="w-full bg-gray-800 rounded-full h-2">
                      <div className="bg-[#10E7E2] h-2 rounded-full transition-all duration-1000" style={{ width: `${results.analysisResults.atsScore}%` }}></div>
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between mb-1.5">
                      <span className="text-sm font-medium text-gray-300 flex items-center gap-2">📝 Readability Score</span>
                      <span className="text-sm font-medium text-gray-400">{results.analysisResults.performanceMetrics.readabilityScore}/100</span>
                    </div>
                    <div className="w-full bg-gray-800 rounded-full h-2">
                      <div className="bg-[#007CFF] h-2 rounded-full transition-all duration-1000" style={{ width: `${results.analysisResults.performanceMetrics.readabilityScore}%` }}></div>
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between mb-1.5">
                      <span className="text-sm font-medium text-gray-300 flex items-center gap-2">⚡ Action Verbs Usage</span>
                      <span className="text-sm font-medium text-gray-400">{results.analysisResults.performanceMetrics.actionVerbsCount} Used</span>
                    </div>
                    <div className="w-full bg-gray-800 rounded-full h-2">
                      <div className="bg-[#9B4DFF] h-2 rounded-full transition-all duration-1000" style={{ width: `${Math.min((results.analysisResults.performanceMetrics.actionVerbsCount / 30) * 100, 100)}%` }}></div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Recommended Keywords Pill Box */}
              <div className="bg-[#111827] border border-gray-800 rounded-2xl p-6">
                <h3 className="text-white font-bold mb-4 flex items-center gap-2 uppercase text-sm tracking-wider">
                  <span>🔑</span> Recommended Keywords to Add
                </h3>
                <div className="flex flex-wrap">
                  {results.analysisResults.atsOptimization.recommendedKeywords.length > 0 ? (
                    results.analysisResults.atsOptimization.recommendedKeywords.map((kw, i) => (
                      <span 
                        key={i} 
                        className="inline-block bg-gray-800 border border-gray-600 text-gray-300 px-3 py-1.5 rounded-lg text-sm mr-2 mb-2 capitalize"
                      >
                        {kw}
                      </span>
                    ))
                  ) : (
                    <p className="text-sm text-gray-400">Great job! You have included all major keywords.</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}