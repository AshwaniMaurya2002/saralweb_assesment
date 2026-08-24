const fs = require("fs");
const path = require("path");

/**
 * Persistent Priority Queue
 *
 * Supports:
 * insert
 * extract_min
 * extract_max
 * peek
 * update
 * delete
 * is_empty
 *
 * Persistence: JSON file
 * Data structure: min-heap + max-heap + Map
 */

class PersistentPriorityQueue {
  constructor(storagePath = "priority_queue.json") {
    this.storagePath = path.resolve(storagePath);

    // id -> { id, priority, value, sequence }
    this.items = new Map();

    // [priority, sequence, id]
    this.minHeap = [];

    // [-priority, sequence, id]
    this.maxHeap = [];

    this.nextId = 1;
    this.nextSequence = 1;

    this.load();
  }

  // ---------- Public API ----------

  insert(value, priority) {
    this.validatePriority(priority);

    const id = this.nextId++;
    const sequence = this.nextSequence++;

    const record = {
      id,
      priority,
      value,
      sequence
    };

    this.items.set(id, record);

    this.pushMin([priority, sequence, id]);
    this.pushMax([-priority, sequence, id]);

    this.save();

    return id;
  }

  extract_min() {
    this.removeStale(this.minHeap, true);

    if (this.minHeap.length === 0) {
      return null;
    }

    const [, , id] = this.popMin();
    const record = this.items.get(id);

    this.items.delete(id);
    this.save();

    return this.publicRecord(record);
  }

  extract_max() {
    this.removeStale(this.maxHeap, false);

    if (this.maxHeap.length === 0) {
      return null;
    }

    const [, , id] = this.popMax();
    const record = this.items.get(id);

    this.items.delete(id);
    this.save();

    return this.publicRecord(record);
  }

  peek() {
    this.removeStale(this.minHeap, true);

    if (this.minHeap.length === 0) {
      return null;
    }

    const [, , id] = this.minHeap[0];
    return this.publicRecord(this.items.get(id));
  }

  update(id, options = {}) {
    if (!this.items.has(id)) {
      throw new Error(`Item ${id} does not exist.`);
    }

    const old = this.items.get(id);

    const newPriority =
      options.priority === undefined ? old.priority : options.priority;

    const newValue =
      options.value === undefined ? old.value : options.value;

    this.validatePriority(newPriority);

    const sequence = this.nextSequence++;

    const updated = {
      id,
      priority: newPriority,
      value: newValue,
      sequence
    };

    this.items.set(id, updated);

    // Old entries remain in the heaps and are removed lazily.
    this.pushMin([newPriority, sequence, id]);
    this.pushMax([-newPriority, sequence, id]);

    this.save();

    return this.publicRecord(updated);
  }

  delete(id) {
    if (!this.items.has(id)) {
      return false;
    }

    this.items.delete(id);
    this.save();

    return true;
  }

  is_empty() {
    return this.items.size === 0;
  }

  // ---------- Heap implementation ----------

  pushMin(entry) {
    this.minHeap.push(entry);
    this.bubbleUpMin(this.minHeap.length - 1);
  }

  pushMax(entry) {
    this.maxHeap.push(entry);
    this.bubbleUpMax(this.maxHeap.length - 1);
  }

  popMin() {
    const root = this.minHeap[0];
    const last = this.minHeap.pop();

    if (this.minHeap.length > 0) {
      this.minHeap[0] = last;
      this.bubbleDownMin(0);
    }

    return root;
  }

  popMax() {
    const root = this.maxHeap[0];
    const last = this.maxHeap.pop();

    if (this.maxHeap.length > 0) {
      this.maxHeap[0] = last;
      this.bubbleDownMax(0);
    }

    return root;
  }

  lessMin(a, b) {
    if (a[0] !== b[0]) return a[0] < b[0];
    return a[1] < b[1];
  }

  greaterMax(a, b) {
    if (a[0] !== b[0]) return a[0] < b[0];
    return a[1] < b[1];
  }

  bubbleUpMin(index) {
    while (index > 0) {
      const parent = Math.floor((index - 1) / 2);

      if (!this.lessMin(this.minHeap[index], this.minHeap[parent])) {
        break;
      }

      [this.minHeap[index], this.minHeap[parent]] = [
        this.minHeap[parent],
        this.minHeap[index]
      ];

      index = parent;
    }
  }

  bubbleDownMin(index) {
    const length = this.minHeap.length;

    while (true) {
      let smallest = index;
      const left = index * 2 + 1;
      const right = index * 2 + 2;

      if (
        left < length &&
        this.lessMin(this.minHeap[left], this.minHeap[smallest])
      ) {
        smallest = left;
      }

      if (
        right < length &&
        this.lessMin(this.minHeap[right], this.minHeap[smallest])
      ) {
        smallest = right;
      }

      if (smallest === index) break;

      [this.minHeap[index], this.minHeap[smallest]] = [
        this.minHeap[smallest],
        this.minHeap[index]
      ];

      index = smallest;
    }
  }

  bubbleUpMax(index) {
    while (index > 0) {
      const parent = Math.floor((index - 1) / 2);

      if (!this.greaterMax(this.maxHeap[index], this.maxHeap[parent])) {
        break;
      }

      [this.maxHeap[index], this.maxHeap[parent]] = [
        this.maxHeap[parent],
        this.maxHeap[index]
      ];

      index = parent;
    }
  }

  bubbleDownMax(index) {
    const length = this.maxHeap.length;

    while (true) {
      let largest = index;
      const left = index * 2 + 1;
      const right = index * 2 + 2;

      if (
        left < length &&
        this.greaterMax(this.maxHeap[left], this.maxHeap[largest])
      ) {
        largest = left;
      }

      if (
        right < length &&
        this.greaterMax(this.maxHeap[right], this.maxHeap[largest])
      ) {
        largest = right;
      }

      if (largest === index) break;

      [this.maxHeap[index], this.maxHeap[largest]] = [
        this.maxHeap[largest],
        this.maxHeap[index]
      ];

      index = largest;
    }
  }

  removeStale(heap, isMinHeap) {
    while (heap.length > 0) {
      const [storedPriority, storedSequence, id] = heap[0];
      const current = this.items.get(id);

      if (!current) {
        isMinHeap ? this.popMin() : this.popMax();
        continue;
      }

      const expectedPriority = isMinHeap
        ? current.priority
        : -current.priority;

      if (
        storedPriority !== expectedPriority ||
        storedSequence !== current.sequence
      ) {
        isMinHeap ? this.popMin() : this.popMax();
        continue;
      }

      break;
    }
  }

  // ---------- Persistence ----------

  save() {
    const data = {
      nextId: this.nextId,
      nextSequence: this.nextSequence,
      items: Array.from(this.items.values())
    };

    const directory = path.dirname(this.storagePath);

    if (!fs.existsSync(directory)) {
      fs.mkdirSync(directory, { recursive: true });
    }

    const tempPath = `${this.storagePath}.tmp`;

    fs.writeFileSync(
      tempPath,
      JSON.stringify(data, null, 2),
      "utf8"
    );

    fs.renameSync(tempPath, this.storagePath);
  }

  load() {
    if (!fs.existsSync(this.storagePath)) {
      return;
    }

    try {
      const data = JSON.parse(
        fs.readFileSync(this.storagePath, "utf8")
      );

      this.nextId = data.nextId || 1;
      this.nextSequence = data.nextSequence || 1;

      for (const record of data.items || []) {
        this.items.set(record.id, record);

        this.pushMin([
          record.priority,
          record.sequence,
          record.id
        ]);

        this.pushMax([
          -record.priority,
          record.sequence,
          record.id
        ]);
      }
    } catch (error) {
      throw new Error(
        `Could not load queue storage: ${this.storagePath}`
      );
    }
  }

  // ---------- Helpers ----------

  validatePriority(priority) {
    if (
      typeof priority !== "number" ||
      Number.isNaN(priority)
    ) {
      throw new TypeError("priority must be a number");
    }
  }

  publicRecord(record) {
    return {
      id: record.id,
      priority: record.priority,
      value: record.value
    };
  }
}

module.exports = PersistentPriorityQueue;


// Demo when running:
// node module.js
if (require.main === module) {
  const queue = new PersistentPriorityQueue("demo_queue.json");

  console.log("Empty:", queue.is_empty());

  const first = queue.insert("Urgent task", 1);
  const second = queue.insert("Normal task", 5);
  const third = queue.insert("Important task", 3);

  console.log("Peek:", queue.peek());
  console.log("Extract min:", queue.extract_min());
  console.log("Extract max:", queue.extract_max());

  queue.update(third, { priority: 10 });

  console.log("After update:", queue.peek());

  queue.delete(third);

  console.log("Empty after delete:", queue.is_empty());
}
