
# CampusMeals - AI Dev and AIOps

Author: Fan Liang

## About the Project

CampusMeals is a food ordering website. In this project, I use AWS and two AI agents to improve deployment and system reliability.

## Technologies

- Angular
- Node.js and Express
- Amazon Bedrock
- EC2, S3, ALB and Auto Scaling
- CloudFormation
- CodePipeline and CodeBuild
- CloudWatch, EventBridge and SNS

## AI Coding Agent

The first AI agent reviews the infrastructure code and suggests improvements. After human approval, the pipeline builds and deploys the approved changes.

## AIOps Agent

The second AI agent analyzes CloudWatch alarms and suggests scaling changes. After human approval, it applies the changes.

The approved configuration is then committed back to GitHub for the first agent to review.

## How to Run Locally

Backend:

    cd backend
    npm install
    node index.js

Frontend:

    cd frontend
    npm install
    npm start

## Project Results

- Both pipelines ran successfully.
- The maximum capacity increased from one to two.
- Both EC2 instances passed the ALB health checks.
- The AIOps changes were preserved in the next deployment.

## Notes

AWS deployment requires your own AWS account, permissions and resource settings. This project is designed for a classroom demonstration.
