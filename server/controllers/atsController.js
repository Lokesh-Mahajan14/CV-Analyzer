import { PDFParse } from "pdf-parse";
import { model } from "../config/gemini.js";

export const analyzeResume = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: "No file uploaded" });
        }

        // Extract text from PDF buffer
        const parser = new PDFParse({ data: req.file.buffer });
        const pdfData = await parser.getText();
        const resumeText = pdfData.text;

        if (!resumeText || resumeText.trim().length === 0) {
            return res.status(400).json({ message: "Could not extract text from PDF" });
        }

        console.log("📄 Resume text extracted, length:", resumeText.length);

        const prompt = `
You are an expert ATS (Applicant Tracking System) resume analyzer. Analyze the following resume and provide a comprehensive evaluation.

Resume Text:
${resumeText}

Provide your analysis in the following JSON format:
{
    "overallScore": <number between 0-100>,
    "issuesCount": <number of issues found>,
    "sections": {
        "content": <score 0-100>,
        "sections": <score 0-100>,
        "atsEssentials": <score 0-100>,
        "tailoring": <score 0-100>
    },
    "analysis": {
        "strengths": [
            "List of strengths (minimum 3)"
        ],
        "weaknesses": [
            "List of weaknesses and improvement suggestions (minimum 3)"
        ]
    }
}

Evaluate based on:
- Content quality and relevance
- Proper section organization (Contact, Summary, Experience, Education, Skills)
- ATS compatibility (keywords, formatting, file type)
- Job market tailoring and customization
`;

        const result = await model.generateContent(prompt);
        const response = await result.response;
        const responseText = response.text();

        console.log("🤖 Gemini Response received");

        // Parse JSON response
        let data;
        try {
            data = JSON.parse(responseText);
        } catch (parseError) {
            console.error("JSON Parse Error:", parseError);
            console.error("Raw response:", responseText);
            return res.status(500).json({ 
                error: "Failed to parse AI response",
                details: "The AI returned invalid JSON"
            });
        }

        res.status(200).json(data);

    } catch (error) {
        console.error("❌ Resume Analysis Error:", error);
        
        if (error.message?.includes("API key")) {
            return res.status(401).json({ 
                error: "Invalid API key",
                details: "Please check your GEMINI_API_KEY in .env file"
            });
        }

        res.status(500).json({ 
            error: "Failed to analyze resume",
            details: error.message 
        });
    }
};
