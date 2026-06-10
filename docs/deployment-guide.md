# Deployment Guide

## Target Shape
- one web application deployment
- one PostgreSQL database
- optional background worker for reminders and certificates

## Environment Separation
- development
- staging
- production

## Deployment Notes
- use environment variables or secret stores for sensitive values
- run migrations before enabling new application code
- verify audit logging, certificate issuance, and reporting queries after deployment
