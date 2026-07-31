# 🚀 TaskForge AI - Enterprise Serverless Task Manager

<div align="center">

[![AWS Architecture](https://img.shields.io/badge/AWS-Serverless-orange?style=for-the-badge&logo=amazonaws)](https://aws.amazon.com/)
[![Lambda](https://img.shields.io/badge/AWS-Lambda-FF9900?style=for-the-badge&logo=awslambda)](https://aws.amazon.com/lambda/)
[![Cognito](https://img.shields.io/badge/AWS-Cognito-DD344C?style=for-the-badge&logo=amazoncognito)](https://aws.amazon.com/cognito/)
[![DynamoDB](https://img.shields.io/badge/AWS-DynamoDB-4053D6?style=for-the-badge&logo=amazondynamodb)](https://aws.amazon.com/dynamodb/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](https://opensource.org/licenses/MIT)

*An enterprise-grade, highly secure, fully serverless task management application built with modern AWS cloud infrastructure and AI-driven capabilities.*

</div>

---

## 📌 Overview

**TaskForge AI** is a production-ready serverless cloud application designed to demonstrate enterprise architecture patterns on Amazon Web Services. It features robust token-based user authentication via Amazon Cognito, a lightning-fast serverless backend powered by AWS Lambda and Amazon API Gateway, and resilient NoSQL persistence using Amazon DynamoDB.

---

## 🏗️ Architecture & Tech Stack

The application follows a clean 3-tier serverless design pattern:

* **Frontend:** HTML5, Modern CSS3 (Enterprise Dark Mode UI), Vanilla JavaScript (ES6+ modular architecture).
* **Authentication & Authorization:** Amazon Cognito User Pools (JWT-based ID/Access Tokens with secure API Gateway Authorizers).
* **Compute Layer:** AWS Lambda (Python 3.11 runtime executing optimized business logic).
* **API Gateway:** Amazon API Gateway (REST API endpoints with CORS enabled and secure routes).
* **Database Layer:** Amazon DynamoDB (Single-table or dedicated item design with provisioned/on-demand capacity).
* **Infrastructure as Code (IaC):** AWS CloudFormation / AWS SAM templates for automated cloud resource provisioning.

---

## 📂 Repository Structure

\\\	ext
TaskForge-AI/
├── 📁 cloudformation/       # AWS Infrastructure as Code templates
├── 📁 lambda/
│   └── task-api/            # Python backend Lambda function & handler
├── 📁 frontend/
│   ├── 📁 assets/           # Images, logos, and UI graphics
│   ├── 📁 css/              # Design stylesheets & themes
│   ├── 📁 js/               # Modular frontend scripts (auth, api, dashboard)
│   ├── dashboard.html       # Enterprise task control center
│   ├── login.html           # Secure user sign-in portal
   ├── signup.html          # User registration & verification flow
│   └── index.html           # Smart router / welcome portal
└── README.md                # Project documentation
\\\

---

## ✨ Key Features

- **🔐 Enterprise Authentication:** Secure sign-up, email verification (OTP), and JWT token management via Amazon Cognito.
- **⚡ Real-Time Task Operations:** Create, read, update, delete (CRUD) tasks seamlessly with instant UI state updates.
- **📊 Advanced Filtering & Search:** Sort tasks by status (Pending, In Progress, Completed) and priority levels.
- **🎨 Modern Dark UI/UX:** Crafted with a professional glassmorphism dark aesthetic, customized for developer and enterprise productivity.
- **🛡️ Secure REST APIs:** Protected endpoints ensuring only authenticated users can access or mutate task data.

---

## 🚀 Getting Started Locally

To run the frontend interface locally for development or testing:

1. Clone the repository:
   \\\ash
   git clone https://github.com/ibad84671/TaskForge-AI.git
   cd TaskForge-AI/frontend
   \\\
2. Open the project in **VS Code**:
   \\\ash
   code .
   \\\
3. Use the **Live Server** extension in VS Code to run login.html, or open it directly in your browser.

---

## ⚙️ Cloud Deployment

The backend infrastructure is fully automated via AWS CloudFormation. 
- Deploy the template located in cloudformation/ to provision your Lambda functions, API Gateway, DynamoDB tables, and Cognito User Pools seamlessly.

---

## 👨‍💻 Author

**Ibad Shaikh**
- GitHub: [@ibad84671](https://github.com/ibad84671)

---

<div align="center">
  <p>Built with ❤️ and AWS Serverless</p>
</div>
