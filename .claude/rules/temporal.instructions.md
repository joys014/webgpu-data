---
applyTo: "**/temporal/**"
---

# Temporal Usage Guide

## Core Principles

- **Workflows**: Deterministic, pure orchestration. No I/O, no non-deterministic ops, static imports only.
- **Activities**: All I/O happens here. Stateless, idempotent functions.
- **Serialization**: Only JSON-serializable data passes between workflows and activities.

## Directory Structure

```
temporal/
├── config/
│   ├── workflowModules.js    # Register workflows, queues, dependencies
│   └── activityModules.js    # Aggregate activity exports
├── providers/                 # Infrastructure (rarely edit)
├── services/                  # Utilities (WorkflowStarter, ProxyActivities)
└── worker.js                  # Worker initialization
app/workflows/
├── <feature>/
│   ├── workflow.js           # Workflow definition
│   └── activities.js         # Activity functions
```

## Writing a Workflow

```javascript
import { proxyActivities, startChild } from "@temporalio/workflow";

const { myActivity, anotherActivity } = proxyActivities({
    startToCloseTimeout: "30 minutes",
    retry: {
        maximumAttempts: 3,
        initialInterval: "1s",
        maximumInterval: "10s",
    },
});

export async function myWorkflow({ tenantId, appId }) {
    const result = await myActivity({ tenantId, appId });
    await anotherActivity({ data: result });

    // Child workflow
    const child = await startChild("childWorkflow", {
        workflowId: `${tenantId}-child`,
        taskQueue: "my_queue",
        args: [{ tenantId }],
    });
    await child.result();

    return { status: 1, message: "Success", data: result };
}
```

## Writing Activities

```javascript
// activities.js - All I/O operations
export async function myActivity({ tenantId, appId }) {
    const data = await db.query({ where: { tenantId, appId } });
    return data;
}

export async function anotherActivity({ data }) {
    await externalApi.post("/endpoint", data);
}
```

## Registering Workflows

**config/workflowModules.js:**

```javascript
const queue_name = `my_queue_${process.env.ENVIRONMENT}`;

export const workflows = {
    myWorkflow: {
        path: new URL("../../app/workflows/feature/workflow.js", import.meta.url).pathname,
        queue: queue_name,
        activityDependencies: ["myActivity", "anotherActivity"],
    },
};
```

**config/activityModules.js:**

```javascript
import * as featureActivities from "../../app/workflows/feature/activities.js";

export const activities = {
    ...featureActivities,
};
```

## Starting Workflows (from API)

```javascript
import { startWorkflow } from "./temporal/services/WorkflowStarter.js";

const result = await startWorkflow("myWorkflow", {
    workflowId: `${tenantId}-${appId}-workflow`,
    taskQueue: `my_queue_${process.env.ENVIRONMENT}`,
    args: [{ tenantId, appId }],
});
```

## Key Rules

| Rule           | Do                             | Don't                      |
| -------------- | ------------------------------ | -------------------------- |
| Workflow I/O   | Call activities                | Direct DB/API calls        |
| Imports        | Static only                    | Dynamic imports            |
| Data           | JSON-serializable              | Classes, functions         |
| Time           | `sleep()` durations            | Absolute timestamps        |
| Long workflows | `continueAsNew` at ~10k events | Let history grow unbounded |
| Errors         | Catch `ChildWorkflowFailure`   | Ignore child failures      |

## Retry Policy Defaults

```javascript
{
    initialInterval: "10s",
    maximumInterval: "2m",
    backoffCoefficient: 3.0,
    maximumAttempts: 3,
}
```

## Modification Scope

- **Edit often**: `config/workflowModules.js`, `config/activityModules.js`, `app/workflows/*/`
- **Edit sparingly**: `providers/`, `services/`, `worker.js`
