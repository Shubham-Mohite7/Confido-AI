# Confido AI


<h3 align="center">
  Evidence-Grounded Hiring Intelligence for the AI Era
</h3>

<p align="center">
  An AI-native hiring intelligence platform designed to help recruiters
  understand candidate claims through structured evidence, semantic matching,
  interview intelligence, security controls, and explainable human review.
</p>

<p align="center">

![Status](https://img.shields.io/badge/status-active%20development-blue)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue)
![Next.js](https://img.shields.io/badge/Next.js-App%20Router-black)
![Node.js](https://img.shields.io/badge/Node.js-20%2B-green)
![Python](https://img.shields.io/badge/Python-3.11%2B-yellow)
![FastAPI](https://img.shields.io/badge/FastAPI-Python-009688)
![Docker](https://img.shields.io/badge/Docker-supported-2496ED)
![License](https://img.shields.io/badge/license-MIT-green)

</p>


---

## Table of Contents

- [Overview](#overview)
- [The Problem](#the-problem)
- [The Core Idea](#the-core-idea)
- [Design Philosophy](#design-philosophy)
- [Product Capabilities](#product-capabilities)
- [End-to-End Hiring Workflow](#end-to-end-hiring-workflow)
- [System Architecture](#system-architecture)
- [Application Architecture](#application-architecture)
- [Resume Intelligence](#resume-intelligence)
- [Semantic Matching](#semantic-matching)
- [Evidence Engine](#evidence-engine)
- [Interview Intelligence](#interview-intelligence)
- [Interview Integrity Signals](#interview-integrity-signals)
- [Human-in-the-Loop Governance](#human-in-the-loop-governance)
- [Security Architecture](#security-architecture)
- [Prompt Injection Defense](#prompt-injection-defense)
- [Data Flow](#data-flow)
- [Background Processing](#background-processing)
- [Real-Time Architecture](#real-time-architecture)
- [Technology Stack](#technology-stack)
- [Repository Structure](#repository-structure)
- [Local Development](#local-development)
- [Docker](#docker)
- [Testing](#testing)
- [Observability](#observability)
- [Privacy & Responsible AI](#privacy--responsible-ai)
- [Current MVP](#current-mvp)
- [Future Roadmap](#future-roadmap)
- [Engineering Principles](#engineering-principles)
- [Project Status](#project-status)
- [Author](#author)
- [License](#license)

---

# Overview

Modern recruitment is changing rapidly.

Candidates can generate and optimize resumes using AI, submit large numbers of applications, use AI assistance during technical interviews, and present highly polished claims that may be difficult to independently verify.

At the same time, traditional Applicant Tracking Systems (ATS) frequently rely on:

- Keyword matching
- Static filtering
- Resume parsing
- Opaque candidate scores
- Fragmented assessment tools
- Manual interview-note synthesis

This creates a new problem:

> **How can hiring teams make evidence-based decisions when the information entering the hiring pipeline can itself be generated, optimized, manipulated, or incomplete?**

**Confido AI** is an exploration of that problem.

Instead of treating a resume as ground truth, Confido treats candidate-provided information as **untrusted input** and attempts to transform it into structured claims, requirements, evidence, signals, gaps, and explainable information for human review.

---
# Workflows
<img width="2048" height="1390" alt="01-problem-landscape" src="https://github.com/user-attachments/assets/7f9e6d8c-0c0a-427f-ad19-b956c54b8324" />
<img width="2047" height="1110" alt="02-recruitment-lifecycle" src="https://github.com/user-attachments/assets/8027f292-8d0a-445b-b2e4-af0f5452bcbe" />
<img width="2047" height="1194" alt="04-evidence-grounded-workflow" src="https://github.com/user-attachments/assets/0057a9a8-bfaf-4de4-aae5-a26fd984d3ad" />
<img width="2048" height="1119" alt="03-traditional-ats-blindspots" src="https://github.com/user-attachments/assets/1574e4df-c64f-468f-8da1-0d96216d2c68" />

<img width="2048" height="1300" alt="05-semantic-matching-pipeline" src="https://github.com/user-attachments/assets/8d62a704-d938-4759-a68c-48f67f09f945" />


<img width="2048" height="1300" alt="06-security-prompt-injection" src="https://github.com/user-attachments/assets/df775b45-ee80-450c-9007-4ad569044b4a" />

<img width="2048" height="1209" alt="07-human-in-the-loop-governance" src="https://github.com/user-attachments/assets/19828560-ab10-47f9-814d-0b953e00af08" />


<img width="2048" height="1300" alt="08-evolution-roadmap" src="https://github.com/user-attachments/assets/eac3456c-52cf-47ee-a1e9-3e4ec7efb753" />


<img width="2048" height="1390" alt="01-problem-landscape" src="https://github.com/user-attachments/assets/27f50c36-6987-42b3-8b10-f669c3cc876f" />
