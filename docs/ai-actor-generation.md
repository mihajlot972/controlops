# AI Actor Generation

## Overview
The actor creation modal now uses AI to automatically generate database actors from natural language questions.

## Configuration
Database settings are stored in `lib/config.ts`:
- Type: SQL Server
- Host: 192.168.85.194
- Port: 1433
- Database: Qraie

## Usage
1. Click the "+" button next to "Data Objects" in the palette
2. Enter a natural language question (e.g., "Get all tickets from the ask table")
3. Provide a desired actor ID (e.g., "tickets.getAll")
4. Click "Generate Actor"

## Process
1. Sends question + database config to AI generator API
2. AI introspects database and generates actor configuration
3. Actor is automatically created with:
   - SQL query
   - Input/output schemas
   - Connection configuration
   - Type and description

## API Endpoint
`https://acetaxi-controlops-b.qryde.net/api/api/ai-actor-generator/generate`

