const fs = require("fs");
const os = require("os");
const path = require("path");
const PersistentPriorityQueue = require("./module");

function testAllOperations() {
  const tempDir = fs.mkdtempSync(
    path.join(os.tmpdir(), "priority-queue-")
  );
  const storage = path.join(tempDir, "queue.json");

  const queue = new PersistentPriorityQueue(storage);

  console.assert(queue.is_empty() === true);

  const low = queue.insert("low", 1);
  const high = queue.insert("high", 10);
  const middle = queue.insert("middle", 5);

  console.assert(queue.peek().value === "low");
  console.assert(queue.extract_max().value === "high");

  queue.update(middle, { priority: 0 });
  console.assert(queue.peek().value === "middle");

  console.assert(queue.delete(middle) === true);
  console.assert(queue.extract_min().value === "low");
  console.assert(queue.is_empty() === true);

  console.assert(queue.delete(99999) === false);

  fs.rmSync(tempDir, { recursive: true, force: true });
}

function testPersistence() {
  const tempDir = fs.mkdtempSync(
    path.join(os.tmpdir(), "priority-queue-")
  );
  const storage = path.join(tempDir, "queue.json");

  const queue1 = new PersistentPriorityQueue(storage);
  const id = queue1.insert({ job: "backup" }, 7);

  // Simulate application restart.
  const queue2 = new PersistentPriorityQueue(storage);

  console.assert(queue2.is_empty() === false);
  console.assert(queue2.peek().id === id);
  console.assert(queue2.peek().value.job === "backup");

  fs.rmSync(tempDir, { recursive: true, force: true });
}

testAllOperations();
testPersistence();

console.log("All tests passed.");
