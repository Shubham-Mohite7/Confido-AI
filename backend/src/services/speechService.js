/**
 * Speech Service
 * 
 * Voice architecture for AI Interview Engine:
 * - Browser WebSpeech transcript processing (no API cost)
 * - Whisper API integration (gated on OPENAI_API_KEY presence)
 * - Audio-to-text preprocessing
 * - Sanitization of voice transcripts (prevent prompt injection via speech)
 */

const { sanitizeAnswer } = require('./answerEvaluator');

// ─── Transcript processing ────────────────────────────────────────────────────

/**
 * Process a transcript from browser WebSpeech API
 * Cleans up common transcription errors before evaluation
 * 
 * @param {string} rawTranscript - Raw text from browser SpeechRecognition API
 * @returns {Object} { cleanedText, wordCount, confidence }
 */
const processWebSpeechTranscript = (rawTranscript) => {
    if (!rawTranscript || typeof rawTranscript !== 'string') {
        return { cleanedText: '', wordCount: 0, confidence: 0 };
    }

    let text = rawTranscript.trim();

    // Fix common ASR (Automatic Speech Recognition) errors
    text = text
        .replace(/\bi\b/g, 'I')                    // lowercase i → I
        .replace(/\s+/g, ' ')                       // collapse multiple spaces
        .replace(/([.!?])\s*([a-z])/g, (_, p, c) => `${p} ${c.toUpperCase()}`) // capitalize after punctuation
        .trim();

    // Sanitize against prompt injection
    const cleanedText = sanitizeAnswer(text);
    const wordCount = cleanedText.split(/\s+/).filter(w => w.length > 0).length;

    // Simple confidence estimation based on transcript completeness
    const hasProperPunctuation = /[.!?]/.test(cleanedText);
    const hasReasonableLength = wordCount >= 10;
    const confidence = hasProperPunctuation && hasReasonableLength ? 0.85 : 0.65;

    return { cleanedText, wordCount, confidence };
};

/**
 * Attempt Whisper API transcription (requires OPENAI_API_KEY)
 * Falls back gracefully if not available
 * 
 * @param {Buffer} audioBuffer - Audio data buffer
 * @param {string} mimeType - Audio MIME type (e.g., 'audio/webm')
 * @returns {Promise<Object>} { text, confidence, source }
 */
const transcribeWithWhisper = async (audioBuffer, mimeType = 'audio/webm') => {
    const apiKey = process.env.OPENAI_API_KEY;

    if (!apiKey) {
        return {
            text: null,
            confidence: 0,
            source: 'whisper_unavailable',
            error: 'OPENAI_API_KEY not configured. Voice transcription requires an OpenAI API key.',
        };
    }

    try {
        // Dynamically require to avoid loading if not needed
        const FormData = require('form-data');
        const axios = require('axios');

        const formData = new FormData();
        formData.append('file', audioBuffer, {
            filename: `recording.${_getExtension(mimeType)}`,
            contentType: mimeType,
        });
        formData.append('model', 'whisper-1');
        formData.append('language', 'en');
        formData.append('response_format', 'json');

        const response = await axios.post('https://api.openai.com/v1/audio/transcriptions', formData, {
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                ...formData.getHeaders(),
            },
            timeout: 30000,
        });

        const rawText = response.data.text || '';
        const cleanedText = sanitizeAnswer(rawText);

        return {
            text: cleanedText,
            confidence: 0.95,
            source: 'whisper',
        };
    } catch (error) {
        console.error('SpeechService: Whisper transcription failed:', error.message);
        return {
            text: null,
            confidence: 0,
            source: 'whisper_error',
            error: error.response?.data?.error?.message || error.message,
        };
    }
};

/**
 * Validate that a voice answer meets minimum length requirements
 * @param {string} transcript - Processed transcript text
 * @returns {{ valid: boolean, reason: string }}
 */
const validateVoiceAnswer = (transcript) => {
    if (!transcript || transcript.trim().length === 0) {
        return { valid: false, reason: 'No speech detected. Please try again.' };
    }
    const wordCount = transcript.split(/\s+/).filter(w => w.length > 0).length;
    if (wordCount < 5) {
        return { valid: false, reason: `Answer too short (${wordCount} words). Please elaborate.` };
    }
    if (wordCount > 600) {
        return { valid: false, reason: `Answer too long (${wordCount} words). Please be more concise.` };
    }
    return { valid: true, reason: '' };
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

const _getExtension = (mimeType) => {
    const map = {
        'audio/webm': 'webm',
        'audio/mp4': 'mp4',
        'audio/ogg': 'ogg',
        'audio/wav': 'wav',
        'audio/mpeg': 'mp3',
    };
    return map[mimeType] || 'webm';
};

/**
 * Check if Whisper transcription is available (API key configured)
 * @returns {boolean}
 */
const isWhisperAvailable = () => !!process.env.OPENAI_API_KEY;

module.exports = {
    processWebSpeechTranscript,
    transcribeWithWhisper,
    validateVoiceAnswer,
    isWhisperAvailable,
};
