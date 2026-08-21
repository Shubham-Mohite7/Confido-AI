const Job = require('../models/Job');
const Organization = require('../models/Organization');
const { callLLM } = require('../utils/llmClient');

/**
 * Parses job description text into structured requirements
 * @param {string} jobDescription 
 * @returns {Array} Array of requirements [{ skill: String, type: 'REQUIRED'|'PREFERRED' }]
 */
const parseJobRequirements = async (jobDescription) => {
    try {
        const systemPrompt = `You are an expert technical recruiter. Extract the key required and preferred skills/capabilities from the given job description. 
Output ONLY valid JSON matching this schema:
{
  "requirements": [
    { "skill": "String", "type": "REQUIRED" | "PREFERRED" }
  ]
}
Do not include markdown blocks, just the JSON string. Keep skills concise (e.g. "Python", "System Design").`;

        const response = await callLLM(systemPrompt, jobDescription, 0.1);

        if (!response) {
            return [];
        }

        // Clean up markdown if LLM includes it
        const cleanJson = response.replace(/```json/g, '').replace(/```/g, '').trim();
        const parsed = JSON.parse(cleanJson);
        
        return parsed.requirements || [];
    } catch (error) {
        console.error('Failed to parse job requirements:', error);
        return []; // Fallback to empty array if parsing fails
    }
};

/**
 * Creates a new job posting
 */
const createJob = async (jobData, userId) => {
    // Determine requirements
    let requirements = jobData.requirements || [];
    if (requirements.length === 0 && jobData.description) {
        requirements = await parseJobRequirements(jobData.description);
    }

    const job = new Job({
        ...jobData,
        createdBy: userId,
        requirements
    });

    await job.save();
    return job;
};

module.exports = {
    parseJobRequirements,
    createJob
};
