# Persistent Priority Queue — JavaScript

## Overview

This project implements a persistent priority queue in JavaScript.

The required operations are:

- `insert`
- `extract_min`
- `extract_max`
- `peek`
- `update`
- `delete`
- `is_empty`

The queue uses a JSON file for persistence, so its state survives program
restarts.

No external npm packages are required.

## Project Structure

```text
persistent_priority_queue/
├── module.js
└── README.md
```

## Requirements

- Node.js 18+ recommended
- No external dependencies

Check Node.js:

```bash
node --version
```

## Run

```bash
node module.js
```

The demo creates `demo_queue.json`.

## Using the Module

```javascript
const PersistentPriorityQueue = require("./module");

const queue = new PersistentPriorityQueue("priority_queue.json");

const id = queue.insert("Process payment", 1);

console.log(queue.peek());

queue.update(id, {
  priority: 2
});

console.log(queue.extract_min());

queue.delete(id);

console.log(queue.is_empty());
```

## Operations

### insert

```javascript
const id = queue.insert("Task A", 5);
```

Adds an item and returns a unique ID.

### extract_min

```javascript
queue.extract_min();
```

Removes and returns the item with the smallest priority.

### extract_max

```javascript
queue.extract_max();
```

Removes and returns the item with the largest priority.

### peek

```javascript
queue.peek();
```

Returns the minimum-priority item without removing it.

### update

```javascript
queue.update(id, {
  priority: 2,
  value: "Updated task"
});
```

Updates an existing item's priority and/or value.

### delete

```javascript
queue.delete(id);
```

Deletes an item by ID.

### is_empty

```javascript
queue.is_empty();
```

Returns `true` when the queue contains no active items.

## Data Structure

The implementation uses three structures:

1. **Map** — stores the authoritative current record for each item.
2. **Min-heap** — provides efficient minimum-priority operations.
3. **Max-heap** — provides efficient maximum-priority operations.

JavaScript does not provide a built-in binary heap, so the heap operations
are implemented directly in `module.js`.

## Why Two Heaps?

A min-heap efficiently finds the smallest priority, but it does not
efficiently find the largest priority.

The assignment requires both:

```text
extract_min()
extract_max()
```

Therefore, the implementation maintains both a min-heap and a max-heap.

## Update and Delete Strategy

An arbitrary item cannot be efficiently removed from a binary heap without
additional indexing.

This implementation uses **lazy deletion**.

The `Map` is the source of truth. When an item is updated, a new heap entry
is added with a new sequence number. The old heap entry remains temporarily.

When an old entry reaches the top of a heap, the implementation checks
whether its priority and sequence still match the current record. If not,
the entry is discarded.

When an item is deleted, it is removed from the `Map`. Any remaining heap
entries for that item are later recognized as stale.

## Tie Handling

If two items have the same priority, a sequence number is used as a
tie-breaker.

Therefore, earlier inserted items are processed first when priorities are
equal.

## Persistence

The queue stores its active records in a JSON file.

Example:

```text
priority_queue.json
```

When the application starts, the file is loaded and both heaps are rebuilt.

After every mutation, the state is written to a temporary file and then
renamed to the target file. This reduces the chance of leaving a partially
written persistence file.

## Complexity

For `n` active items:

| Operation | Complexity |
|---|---|
| `insert` | O(log n) |
| `extract_min` | O(log n) amortized |
| `extract_max` | O(log n) amortized |
| `peek` | O(1) amortized |
| `update` | O(log n) |
| `delete` | O(1) |
| `is_empty` | O(1) |

Persistence writes the complete active state after mutations, so the disk
write itself is O(n). The in-memory priority queue operations retain the
complexities above.

## Real-World Use Cases

Priority queues are useful when tasks should be processed according to
importance rather than simply by arrival time.

Examples:

- **Operating systems:** scheduling processes according to priority.
- **Network routers:** handling important or latency-sensitive packets.
- **Customer support:** resolving critical incidents before normal tickets.
- **Job processing systems:** processing urgent background jobs first.
- **Dijkstra's and A* algorithms:** selecting the next lowest-cost node.
- **Event simulation:** processing events according to their timestamp.
- **Incident management:** handling high-severity incidents first.

## Interview Explanation

### Why did you choose a heap?

A binary heap provides O(log n) insertion and removal while giving O(1)
access to the root element.

### Why two heaps?

The assignment requires both minimum and maximum extraction. A min-heap
handles the minimum and a max-heap handles the maximum.

### Why use a Map?

The Map provides fast lookup by item ID and acts as the authoritative
source of truth for updates and deletes.

### Why lazy deletion?

Directly searching for an arbitrary item inside a heap can take O(n).
Lazy deletion avoids that search. Stale heap entries are removed when they
reach the top.

### Why file-based persistence?

The assignment permits either file storage or PostgreSQL. File-based JSON
storage keeps the project self-contained and requires no database server or
external dependency.

### What happens after restart?

The JSON file is read when the queue is created. Active records are loaded
into the Map and the two heaps are rebuilt.

## Submission

The required main implementation file is:

```text
module.js
```
