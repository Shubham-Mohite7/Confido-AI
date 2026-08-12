const Candidate = require('../models/Candidate');
const HiringAnalytics = require('../models/HiringAnalytics');
const PlacementIntelligence = require('../models/PlacementIntelligence');
const EvidenceSummary = require('../models/EvidenceSummary');
const JobRole = require('../models/JobRole');

const DEFAULT_RECRUITER = '000000000000000000000000';

const seedDatabase = async () => {
    try {
        console.log('🔄 Checking if database needs seeding...');
        // Mock Data seeding disabled by user request to prevent data leakage and demo data bleeding.
        // We only seed global Job Roles which are required system-level configurations, not user mock data.

        // 5. Seed Job Roles
        const jobRoleCount = await JobRole.countDocuments();
        if (jobRoleCount === 0) {
            console.log('🌱 Seeding Job Roles...');
            const roles = [
                {
                    title: 'Software Engineer',
                    requiredSkills: ['Javascript', 'Python', 'Java', 'Data Structures', 'Algorithms', 'SQL'],
                    preferredSkills: ['C++', 'Go', 'Docker', 'Git'],
                    softSkills: ['Problem Solving', 'Communication', 'Teamwork'],
                    expectedProjects: { count: 2, description: 'Demonstrated proficiency in building applications and optimizing algorithms.' },
                    expectedExperience: '0-2 years',
                    expectedTools: ['Git', 'VS Code', 'GitHub'],
                    expectedTechnologies: ['Node.js', 'React', 'PostgreSQL']
                },
                {
                    title: 'Frontend Developer',
                    requiredSkills: ['HTML', 'CSS', 'Javascript', 'React', 'TypeScript'],
                    preferredSkills: ['Redux', 'Next.js', 'TailwindCSS', 'Figma'],
                    softSkills: ['Attention to Detail', 'Design Thinking', 'Communication'],
                    expectedProjects: { count: 2, description: 'Responsive web apps displaying modern UI/UX practices and state management.' },
                    expectedExperience: '0-2 years',
                    expectedTools: ['npm', 'Webpack', 'Vite'],
                    expectedTechnologies: ['React', 'Vue', 'TailwindCSS']
                },
                {
                    title: 'Backend Developer',
                    requiredSkills: ['Node.js', 'Python', 'Express', 'SQL', 'MongoDB'],
                    preferredSkills: ['Django', 'PostgreSQL', 'Docker', 'Redis'],
                    softSkills: ['System Design', 'Logical Thinking', 'API Design'],
                    expectedProjects: { count: 2, description: 'Restful APIs, database design, and microservices architecture.' },
                    expectedExperience: '0-2 years',
                    expectedTools: ['Postman', 'Docker', 'AWS'],
                    expectedTechnologies: ['Express', 'FastAPI', 'PostgreSQL']
                },
                {
                    title: 'Full Stack Developer',
                    requiredSkills: ['React', 'Node.js', 'Javascript', 'SQL', 'Express'],
                    preferredSkills: ['TypeScript', 'Docker', 'Next.js', 'PostgreSQL'],
                    softSkills: ['End-to-end Ownership', 'Adaptability', 'Problem Solving'],
                    expectedProjects: { count: 3, description: 'Full stack deployment with user authentication, databases, and CRUD.' },
                    expectedExperience: '0-3 years',
                    expectedTools: ['Git', 'Docker', 'AWS', 'Postman'],
                    expectedTechnologies: ['React', 'Node.js', 'MongoDB', 'PostgreSQL']
                },
                {
                    title: 'AI Engineer',
                    requiredSkills: ['Python', 'PyTorch', 'TensorFlow', 'LLMs', 'Prompt Engineering'],
                    preferredSkills: ['Hugging Face', 'LangChain', 'FastAPI', 'Vector Databases'],
                    softSkills: ['Research Mindset', 'Data Logic', 'Analysis'],
                    expectedProjects: { count: 2, description: 'RAG pipelines, model fine-tuning, and AI agent integration.' },
                    expectedExperience: '0-2 years',
                    expectedTools: ['Jupyter Notebook', 'Git', 'Google Colab'],
                    expectedTechnologies: ['OpenAI API', 'ChromaDB', 'LangChain']
                },
                {
                    title: 'ML Engineer',
                    requiredSkills: ['Python', 'Machine Learning', 'Scikit-learn', 'Pandas', 'NumPy'],
                    preferredSkills: ['Deep Learning', 'PyTorch', 'MLflow', 'Docker'],
                    softSkills: ['Mathematical Analysis', 'Critical Thinking'],
                    expectedProjects: { count: 2, description: 'End-to-end machine learning model training, validation, and deployment.' },
                    expectedExperience: '1-3 years',
                    expectedTools: ['Docker', 'Kubeflow', 'AWS SageMaker'],
                    expectedTechnologies: ['Python', 'Scikit-learn', 'TensorFlow']
                },
                {
                    title: 'Data Scientist',
                    requiredSkills: ['Python', 'R', 'SQL', 'Data Visualization', 'Pandas'],
                    preferredSkills: ['Tableau', 'PowerBI', 'Hadoop', 'Spark'],
                    softSkills: ['Storytelling with Data', 'Business Acumen'],
                    expectedProjects: { count: 2, description: 'Data modeling, statistical hypothesis testing, and business reporting.' },
                    expectedExperience: '0-2 years',
                    expectedTools: ['SQL Server', 'Jupyter', 'Excel'],
                    expectedTechnologies: ['Python', 'SQL', 'Seaborn']
                },
                {
                    title: 'DevOps Engineer',
                    requiredSkills: ['Docker', 'Kubernetes', 'CI/CD', 'Linux', 'AWS'],
                    preferredSkills: ['Terraform', 'Ansible', 'Bash scripting', 'Prometheus'],
                    softSkills: ['Collaboration', 'Automation Mindset', 'Troubleshooting'],
                    expectedProjects: { count: 2, description: 'Automated CI/CD pipelines, container orchestration, and infrastructure as code.' },
                    expectedExperience: '1-3 years',
                    expectedTools: ['Jenkins', 'GitHub Actions', 'Terraform', 'Kubernetes'],
                    expectedTechnologies: ['AWS', 'Docker', 'Linux']
                },
                {
                    title: 'Cloud Engineer',
                    requiredSkills: ['AWS', 'Cloud Architecture', 'Linux', 'Network Security'],
                    preferredSkills: ['Azure', 'GCP', 'Terraform', 'Docker'],
                    softSkills: ['System Engineering', 'Scalability Design'],
                    expectedProjects: { count: 2, description: 'High availability cloud infrastructure design and security configurations.' },
                    expectedExperience: '0-2 years',
                    expectedTools: ['AWS CLI', 'Terraform', 'CloudWatch'],
                    expectedTechnologies: ['AWS', 'Linux', 'Docker']
                },
                {
                    title: 'Cyber Security Engineer',
                    requiredSkills: ['Network Security', 'Cryptography', 'Linux', 'Penetration Testing'],
                    preferredSkills: ['Wireshark', 'Metasploit', 'SIEM', 'OWASP'],
                    softSkills: ['Analytical Mindset', 'Attention to Detail', 'Ethical Thinking'],
                    expectedProjects: { count: 2, description: 'Vulnerability assessment reporting, firewalls, and incident response simulations.' },
                    expectedExperience: '1-3 years',
                    expectedTools: ['Nmap', 'Wireshark', 'Kali Linux'],
                    expectedTechnologies: ['Linux', 'SIEM Tools', 'Python']
                }
            ];
            await JobRole.insertMany(roles);
            console.log('✅ Job Roles seeded successfully!');
        }

        console.log('🏁 Database checking/seeding complete.');
    } catch (error) {
        console.error('❌ Database seeding error:', error.message);
    }
};

module.exports = { seedDatabase };
