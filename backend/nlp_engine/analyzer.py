# backend/nlp_engine/analyzer.py
import sys
import json
import re
import PyPDF2
import spacy
from textstat import textstat
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from collections import Counter

# Load Spacy's English model
nlp = spacy.load("en_core_web_sm")

def extract_text_from_pdf(pdf_path):
    """Extracts text from a PDF file using PyPDF2."""
    text = ""
    try:
        with open(pdf_path, 'rb') as file:
            reader = PyPDF2.PdfReader(file)
            for page in reader.pages:
                extracted = page.extract_text()
                if extracted:
                    text += extracted
    except Exception as e:
        print(f"Error extracting PDF text: {e}", file=sys.stderr)
    return text

def clean_text(text):
    """Cleans text for analysis (lowercasing, special characters, extra spaces)."""
    text = text.lower()
    text = re.sub(r'\s+', ' ', text).strip() # Remove extra whitespace
    return text

def calculate_ats_score(resume_text, job_description):
    """Calculates a realistic ATS score using Keyword Overlap + Semantic Similarity."""
    
    # 1. Safety check for empty text (prevents crashing or weird 0/1 scores)
    if not resume_text.strip() or not job_description.strip():
        return 0

    # 2. Extract meaningful words (lemmas) using Spacy
    doc_res = nlp(clean_text(resume_text))
    doc_jd = nlp(clean_text(job_description))
    
    # Filter out stop words (and, the, but) and only keep actual words
    jd_words = set([token.lemma_ for token in doc_jd if not token.is_stop and token.is_alpha])
    res_words = set([token.lemma_ for token in doc_res if not token.is_stop and token.is_alpha])
    
    if not jd_words:
        return 0

    # 3. Calculate Keyword Overlap Score (How many JD requirements are met?)
    overlap_count = len(jd_words.intersection(res_words))
    overlap_score = (overlap_count / len(jd_words)) * 100

    # 4. Calculate Semantic Similarity (TF-IDF)
    try:
        # Re-join the words into strings for the Vectorizer
        lem_resume = " ".join(res_words)
        lem_jd = " ".join(jd_words)
        vectorizer = TfidfVectorizer()
        sparse_matrix = vectorizer.fit_transform([lem_resume, lem_jd])
        cosine_sim = cosine_similarity(sparse_matrix[0:1], sparse_matrix[1:2])[0][0]
        semantic_score = cosine_sim * 100
    except ValueError:
        semantic_score = 0

    # 5. Blend the scores 
    # Real ATS systems weigh exact keyword matches heavily. We use 70% Keyword / 30% Context.
    final_score = (overlap_score * 0.7) + (semantic_score * 0.3)
    
    # Return a clean integer between 0 and 100
    return min(max(round(final_score), 0), 100)

def extract_quantifiable_metrics(resume_text):
    """Checks if the resume uses quantifiable metrics (numbers/percentages/currency)."""
    pattern = r'\b(\d{1,3}(?:,\d{3})*|\d+)\s*[%$m]\b|\bsaved\s*\$\s*[\d,]+\b'
    # Simple check if numbers are followed by units or specific verb contexts
    matches = re.findall(pattern, resume_text, re.IGNORECASE)
    return len(matches) > 3, len(matches) # Return (Pass/Fail, Count)

def get_performance_metrics(resume_text):
    """Generates Performance Metrics using Textstat and Spacy."""
    doc = nlp(resume_text)
    
    # Action Verbs (using specific Spacy Matcher or POS tagging)
    action_verb_tags = ['VERB']
    action_verbs = [token.text for token in doc if token.pos_ in action_verb_tags]

    # Readability: Use textstat library. We will map grade level to a 0-100 score.
    grade_level = textstat.flesch_kincaid_grade(resume_text)
    # An ideal professional resume readability is grade 10-12. Let's make an ideal score logic.
    if grade_level <= 12:
        readability_score = 90
    elif grade_level <= 14:
        readability_score = 75
    else:
        readability_score = 50

    return {
        "readabilityScore": readability_score,
        "wordCount": len(resume_text.split()),
        "actionVerbsCount": len(action_verbs)
    }

def generate_optimization_checklist(resume_text, job_description, score, verbs_count, metrics_pass):
    """Generates the ATS Optimization features."""
    doc_resume = nlp(clean_text(resume_text))
    doc_jd = nlp(clean_text(job_description))

    # 1. Compatibility Checklist (Rules-based)
    checklist = [
        {"item": "Standard Section Headings (Experience, Skills, Education)", "passed": False},
        {"item": "Use of Action Verbs (Over 20)", "passed": verbs_count > 20},
        {"item": "Quantifiable Metrics Present (Over 3)", "passed": metrics_pass},
        {"item": "Adequate Job Description Match (Over 50%)", "passed": score > 50},
    ]

    # Check for standard sections (heuristic approach)
    standard_headings = ["experience", "education", "skills", "projects", "employment", "history", "qualification"]
    resume_headings = []
    
    for heading in standard_headings:
        if re.search(r'\b' + re.escape(heading) + r'\b', resume_text, re.IGNORECASE):
            resume_headings.append(heading)

    if len(resume_headings) >= 3:
        checklist[0]['passed'] = True

    # 2. Recommended Keywords (Missing Nouns/Proper Nouns from JD)
    def extract_keywords(doc):
        # Focus on nouns, proper nouns, and adjectives from JD as primary keywords
        keywords = [token.lemma_.lower() for token in doc if token.pos_ in ['NOUN', 'PROPN', 'ADJ'] and not token.is_stop]
        return Counter(keywords)

    jd_keyword_counts = extract_keywords(doc_jd)
    resume_keyword_counts = extract_keywords(doc_resume)

    # Find keywords that appear more in JD than Resume
    missing_keywords = []
    for kw, count in jd_keyword_counts.most_common(20): # Look at top 20
        # If a top JD keyword appears infrequently (or not at all) in the resume
        if resume_keyword_counts[kw] < (count * 0.5) or resume_keyword_counts[kw] == 0:
            missing_keywords.append(kw)

    return checklist, missing_keywords[:10] # Return top 10

def identify_strengths_improvements(resume_text, job_description, score, verbs_count, metrics_pass, readability):
    """Identify key strengths and improvements based on all results."""
    doc_resume = nlp(clean_text(resume_text))
    doc_jd = nlp(clean_text(job_description))
    
    strengths = []
    improvements = []

    # 1. Overall Score
    if score > 70: strengths.append("Strong Job Description Match")
    elif score < 40: improvements.append("Your resume has low semantic alignment with the Job Description. Add core skills.")

    # 2. Performance Metrics
    if readability >= 85: strengths.append("Professional, well-written tone (Great readability)")
    elif readability < 60: improvements.append("Resume may be too complex. Simplify language and use bullet points.")

    if verbs_count > 30: strengths.append("Strong use of action verbs throughout")
    elif verbs_count < 15: improvements.append("Increase use of strong, professional action verbs (e.g., 'managed', 'developed').")

    if metrics_pass: strengths.append("Good inclusion of quantifiable achievements (metrics/percentages)")
    else: improvements.append("Add specific, quantifiable metrics to demonstrate impact (e.g., 'Increased efficiency by 15%')")

    # 3. Specific Keyword Strengths (if a unique proper noun/skill in JD is present)
    proper_nouns_jd = set([token.lemma_.lower() for token in doc_jd if token.pos_ == 'PROPN'])
    proper_nouns_resume = set([token.lemma_.lower() for token in doc_resume if token.pos_ == 'PROPN'])
    unique_matches = list(proper_nouns_jd.intersection(proper_nouns_resume))
    if len(unique_matches) > 3:
        strengths.append(f"Successfully included key technical terms: {', '.join(unique_matches[:3])}")
    
    return strengths, improvements

# --- MAIN EXECUTION ---
if __name__ == "__main__":
    if len(sys.argv) < 3:
        print(json.dumps({"error": "Missing input file path or job description"}), file=sys.stderr)
        sys.exit(1)

    pdf_path = sys.argv[1]
    jd_text = sys.argv[2]
    
    # 1. Text Extraction
    resume_raw_text = extract_text_from_pdf(pdf_path)
    
    # Handle extraction failure
    if not resume_raw_text:
        print(json.dumps({"error": "Could not extract readable text from PDF"}), file=sys.stderr)
        sys.exit(1)

    # 2. Core Calculations
    ats_score = calculate_ats_score(resume_raw_text, jd_text)
    metrics_pass, _ = extract_quantifiable_metrics(resume_raw_text)
    perf_metrics = get_performance_metrics(resume_raw_text)
    
    # 3. Derived Logic
    checklist, recommended_keywords = generate_optimization_checklist(
        resume_raw_text, jd_text, ats_score, perf_metrics['actionVerbsCount'], metrics_pass
    )
    
    strengths, improvements = identify_strengths_improvements(
        resume_raw_text, jd_text, ats_score, perf_metrics['actionVerbsCount'], metrics_pass, perf_metrics['readabilityScore']
    )

    # 4. JSON Structure for MongoDB
    final_output = {
        "candidateName": "Analyzed Applicant", # Placeholder
        "jobDescriptionPreview": jd_text[:200] + "...", # Preview for Mongo
        "analysisResults": {
            "atsScore": ats_score,
            "topStrengths": strengths,
            "mainImprovements": improvements,
            "performanceMetrics": perf_metrics,
            "atsOptimization": {
                "checklist": checklist,
                "recommendedKeywords": recommended_keywords
            }
        }
    }
    
    # 5. Send result to Node.js stdout
    print(json.dumps(final_output))