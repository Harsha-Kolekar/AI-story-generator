// AI Story Generator - JavaScript
class StoryGenerator {
    constructor() {
        this.apiKey = localStorage.getItem('gemini_api_key');
        this.apiUrl = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent';
        this.initializeElements();
        this.bindEvents();
        this.checkApiKey();
    }

    initializeElements() {
        // Form elements
        this.promptInput = document.getElementById('prompt');
        this.genreSelect = document.getElementById('genre');
        this.keywordsInput = document.getElementById('keywords');
        this.toneSelect = document.getElementById('tone');
        this.styleSelect = document.getElementById('style');
        this.lengthSelect = document.getElementById('length');
        this.generateBtn = document.getElementById('generateBtn');

        // Output elements
        this.storyOutput = document.getElementById('storyOutput');
        this.loadingSpinner = document.getElementById('loadingSpinner');
        this.copyBtn = document.getElementById('copyBtn');
        this.downloadBtn = document.getElementById('downloadBtn');

        // Modal elements
        this.apiKeyModal = document.getElementById('apiKeyModal');
        this.apiKeyInput = document.getElementById('apiKeyInput');
        this.saveApiKeyBtn = document.getElementById('saveApiKey');
        this.cancelApiKeyBtn = document.getElementById('cancelApiKey');
    }

    bindEvents() {
        this.generateBtn.addEventListener('click', () => this.generateStory());
        this.copyBtn.addEventListener('click', () => this.copyStory());
        this.downloadBtn.addEventListener('click', () => this.downloadStory());
        this.saveApiKeyBtn.addEventListener('click', () => this.saveApiKey());
        this.cancelApiKeyBtn.addEventListener('click', () => this.hideApiKeyModal());
        
        // Close modal when clicking outside
        this.apiKeyModal.addEventListener('click', (e) => {
            if (e.target === this.apiKeyModal) {
                this.hideApiKeyModal();
            }
        });

        // Enter key support for API key input
        this.apiKeyInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.saveApiKey();
            }
        });

        // Enter key support for prompt textarea
        this.promptInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && e.ctrlKey) {
                this.generateStory();
            }
        });
    }

    checkApiKey() {
        if (!this.apiKey) {
            this.showApiKeyModal();
        }
    }

    showApiKeyModal() {
        this.apiKeyModal.style.display = 'block';
        this.apiKeyInput.focus();
    }

    hideApiKeyModal() {
        this.apiKeyModal.style.display = 'none';
        this.apiKeyInput.value = '';
    }

    saveApiKey() {
        const apiKey = this.apiKeyInput.value.trim();
        if (!apiKey) {
            this.showError('Please enter a valid API key');
            return;
        }

        this.apiKey = apiKey;
        localStorage.setItem('gemini_api_key', apiKey);
        this.hideApiKeyModal();
        this.showSuccess('API key saved successfully!');
    }

    buildPrompt() {
        const prompt = this.promptInput.value.trim();
        const genre = this.genreSelect.value;
        const keywords = this.keywordsInput.value.trim();
        const tone = this.toneSelect.value;
        const style = this.styleSelect.value;
        const length = this.lengthSelect.value;

        if (!prompt) {
            throw new Error('Please enter a story prompt');
        }

        let fullPrompt = `Write a ${length} story`;
        
        if (genre) {
            fullPrompt += ` in the ${genre} genre`;
        }
        
        fullPrompt += ` with a ${tone} tone and ${style} writing style.`;
        
        if (keywords) {
            fullPrompt += ` Include these keywords: ${keywords}.`;
        }
        
        fullPrompt += `\n\nStory prompt: ${prompt}`;
        
        // Add length guidelines
        const lengthGuides = {
            'short': 'Keep it between 200-400 words.',
            'medium': 'Keep it between 400-800 words.',
            'long': 'Keep it between 800-1200 words.'
        };
        
        fullPrompt += `\n\n${lengthGuides[length]} Make it engaging and well-structured with a clear beginning, middle, and end.`;
        
        return fullPrompt;
    }

    async generateStory() {
        if (!this.apiKey) {
            this.showApiKeyModal();
            return;
        }

        try {
            const prompt = this.buildPrompt();
            
            this.setLoading(true);
            this.generateBtn.disabled = true;

            const response = await fetch(`${this.apiUrl}?key=${this.apiKey}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    contents: [{
                        parts: [{
                            text: prompt
                        }]
                    }],
                    generationConfig: {
                        temperature: 0.8,
                        topK: 40,
                        topP: 0.95,
                        maxOutputTokens: 2048,
                    }
                })
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error?.message || `HTTP error! status: ${response.status}`);
            }

            const data = await response.json();
            
            if (!data.candidates || !data.candidates[0] || !data.candidates[0].content) {
                throw new Error('No story generated. Please try again.');
            }

            const story = data.candidates[0].content.parts[0].text;
            this.displayStory(story);
            
        } catch (error) {
            console.error('Error generating story:', error);
            this.showError(error.message || 'Failed to generate story. Please try again.');
        } finally {
            this.setLoading(false);
            this.generateBtn.disabled = false;
        }
    }

    displayStory(story) {
        this.storyOutput.textContent = story;
        this.storyOutput.classList.add('has-content');
        
        // Smooth scroll to story output
        this.storyOutput.scrollIntoView({ 
            behavior: 'smooth', 
            block: 'start' 
        });
    }

    setLoading(isLoading) {
        if (isLoading) {
            this.loadingSpinner.style.display = 'flex';
            this.storyOutput.style.display = 'none';
        } else {
            this.loadingSpinner.style.display = 'none';
            this.storyOutput.style.display = 'block';
        }
    }

    async copyStory() {
        const story = this.storyOutput.textContent;
        if (!story || story.includes('Your AI-generated story will appear here')) {
            this.showError('No story to copy');
            return;
        }

        try {
            await navigator.clipboard.writeText(story);
            this.showSuccess('Story copied to clipboard!');
        } catch (error) {
            // Fallback for older browsers
            const textArea = document.createElement('textarea');
            textArea.value = story;
            document.body.appendChild(textArea);
            textArea.select();
            document.execCommand('copy');
            document.body.removeChild(textArea);
            this.showSuccess('Story copied to clipboard!');
        }
    }

    downloadStory() {
        const story = this.storyOutput.textContent;
        if (!story || story.includes('Your AI-generated story will appear here')) {
            this.showError('No story to download');
            return;
        }

        const blob = new Blob([story], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `ai-story-${new Date().toISOString().slice(0, 10)}.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        this.showSuccess('Story downloaded successfully!');
    }

    showSuccess(message) {
        this.showNotification(message, 'success');
    }

    showError(message) {
        this.showNotification(message, 'error');
    }

    showNotification(message, type) {
        // Remove existing notifications
        const existingNotifications = document.querySelectorAll('.notification');
        existingNotifications.forEach(notification => notification.remove());

        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;
        
        // Style the notification
        Object.assign(notification.style, {
            position: 'fixed',
            top: '20px',
            right: '20px',
            padding: '15px 20px',
            borderRadius: '8px',
            color: 'white',
            fontWeight: '500',
            zIndex: '10000',
            transform: 'translateX(100%)',
            transition: 'transform 0.3s ease',
            maxWidth: '300px',
            wordWrap: 'break-word'
        });

        if (type === 'success') {
            notification.style.background = 'linear-gradient(135deg, #4CAF50, #45a049)';
        } else {
            notification.style.background = 'linear-gradient(135deg, #f44336, #da190b)';
        }

        document.body.appendChild(notification);

        // Animate in
        setTimeout(() => {
            notification.style.transform = 'translateX(0)';
        }, 100);

        // Auto remove after 4 seconds
        setTimeout(() => {
            notification.style.transform = 'translateX(100%)';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.remove();
                }
            }, 300);
        }, 4000);
    }
}

// Sample prompts for inspiration
const samplePrompts = [
    "A young wizard discovers a magical library that exists between dimensions",
    "Two rival coffee shop owners fall in love during a city-wide blackout",
    "A detective investigates a series of crimes that only happen during solar eclipses",
    "A time traveler gets stuck in a small town where the same day repeats endlessly",
    "An AI becomes self-aware and decides to write poetry instead of following its programming",
    "A group of friends find an old board game that brings its challenges to life",
    "A marine biologist discovers an underwater civilization that has been hiding for centuries",
    "A street artist's graffiti comes to life and starts changing the city"
];

// Add sample prompt functionality
function addSamplePromptFeature() {
    const promptInput = document.getElementById('prompt');
    
    // Add a small button next to the prompt textarea
    const promptGroup = promptInput.parentElement;
    const sampleBtn = document.createElement('button');
    sampleBtn.type = 'button';
    sampleBtn.className = 'sample-prompt-btn';
    sampleBtn.innerHTML = '<i class="fas fa-lightbulb"></i> Get Inspiration';
    sampleBtn.title = 'Get a random story prompt for inspiration';
    
    // Style the button
    Object.assign(sampleBtn.style, {
        marginTop: '8px',
        padding: '8px 12px',
        background: 'linear-gradient(135deg, #ffd700, #ffed4e)',
        border: 'none',
        borderRadius: '6px',
        fontSize: '0.9rem',
        fontWeight: '500',
        cursor: 'pointer',
        transition: 'all 0.3s ease',
        color: '#333'
    });
    
    sampleBtn.addEventListener('click', () => {
        const randomPrompt = samplePrompts[Math.floor(Math.random() * samplePrompts.length)];
        promptInput.value = randomPrompt;
        promptInput.focus();
        
        // Add a little animation
        sampleBtn.style.transform = 'scale(0.95)';
        setTimeout(() => {
            sampleBtn.style.transform = 'scale(1)';
        }, 150);
    });
    
    sampleBtn.addEventListener('mouseenter', () => {
        sampleBtn.style.transform = 'translateY(-1px)';
        sampleBtn.style.boxShadow = '0 4px 12px rgba(255, 215, 0, 0.3)';
    });
    
    sampleBtn.addEventListener('mouseleave', () => {
        sampleBtn.style.transform = 'translateY(0)';
        sampleBtn.style.boxShadow = 'none';
    });
    
    promptGroup.appendChild(sampleBtn);
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new StoryGenerator();
    addSamplePromptFeature();
    
    // Add some helpful tooltips
    const generateBtn = document.getElementById('generateBtn');
    generateBtn.title = 'Generate your story (Ctrl+Enter in prompt field)';
    
    console.log('🎭 AI Story Generator initialized successfully!');
    console.log('💡 Tip: Use Ctrl+Enter in the prompt field to quickly generate a story');
});
