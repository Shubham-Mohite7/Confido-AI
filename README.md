# Confido AI

<p align="center">
  <strong>Evidence-Grounded Hiring Intelligence for the AI Era</strong>
</p>

<p align="center">
  An AI-native hiring platform designed to help recruiters evaluate candidate claims through structured evidence, semantic matching, interview intelligence, and explainable human-in-the-loop workflows.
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

## Overview

Modern hiring is increasingly affected by a fundamental trust problem.

Candidates can generate highly optimized resumes, applications can be submitted at scale, technical claims can be difficult to verify, and AI-assisted interviews introduce new forms of uncertainty.

At the same time, traditional ATS workflows often depend heavily on keyword matching and opaque scoring systems.

**Confido AI explores a different approach:**

> **Move from evaluating documents to evaluating evidence.**

Instead of treating a resume as ground truth, Confido processes candidate-provided information as **untrusted input**, extracts structured claims, compares those claims against job requirements, identifies supporting evidence and gaps, and presents the results to a human recruiter.

The goal is not to replace the recruiter.

The goal is to give the recruiter a better evidence layer for making informed decisions.

---

## Core Philosophy

```text
Candidate Data
      │
      ▼
┌──────────────────────┐
│ Secure Ingestion     │
│ & Parsing            │
└──────────┬───────────┘
           │
           ▼
┌──────────────────────┐
│ Claims & Requirement  │
│ Extraction            │
└──────────┬───────────┘
           │
           ▼
┌──────────────────────┐
│ Semantic Matching     │
│ & Evidence Analysis   │
└──────────┬───────────┘
           │
           ▼
┌──────────────────────┐
│ Explainable Evidence  │
│ & Gap Analysis        │
└──────────┬───────────┘
           │
           ▼
┌──────────────────────┐
│ Human Recruiter       │
│ Review & Decision     │
└──────────────────────┘
