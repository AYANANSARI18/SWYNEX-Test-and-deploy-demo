# Test and Deploy Demo (SWYNEX Task 04)

Recruitment portal demo (React dashboard and Express API). All data is **synthetic** and login is **simulated**.

QA report: [report/QA-report.pdf](report/QA-report.pdf)

## Run

Needs Node.js 22.12 or newer.

    npm install
    npm test
    npm start

Open `http://localhost:3000`.

## Deploy on Render (free web service)

- Build command: `npm install --include=dev && npm run build`
- Start command: `node src/server.js`

## Original-to-output workflow

```mermaid
flowchart LR
    A[data/practice-data.csv] --> B[Express API]
    B <--> C[React dashboard]
    D[Tests] --> E[output and evidence]
    E --> F[report/QA-report.pdf]
    F --> G[Render demo]
```

## Assumptions

Workflow and permissions are the same as in Tasks 01 to 03.

## Limitations

- The role header is trusted, so anyone can act as a recruiter. Do not use for real data.
- Data is in memory and resets when the server restarts or sleeps.
- `submitted_date` values are placeholder text.
- No rate limiting, database or pagination.
