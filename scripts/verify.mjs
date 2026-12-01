#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";

const root = fileURLToPath(new URL("..", import.meta.url));
const install = process.argv.includes("--install");
const projects = [
  {
    name: "Vanilla student and inventory CRUD",
    dir: "assignments/vanilla-crud",
  },
  {
    name: "React student management",
    dir: "assignments/react-student-management",
    build: true,
  },
  {
    name: "React inventory management",
    dir: "assignments/react-inventory-management",
    build: true,
  },
  { name: "React task tracker", dir: "assignments/react-js", build: true },
  {
    name: "React persistent counter",
    dir: "assignments/react-counter",
    build: true,
  },
  { name: "Express task-manager API", dir: "assignments/express-task-manager" },
];
function run(command, args, cwd = root) {
  const result = spawnSync(command, args, {
    cwd,
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  if (result.error) {
    console.error(result.error.message);
    process.exit(1);
  }
  if (result.status !== 0) process.exit(result.status || 1);
}
for (const project of projects) {
  console.log(`\n=== ${project.name} ===`);
  const cwd = resolve(root, project.dir);
  if (install) run("npm", ["ci", "--no-audit", "--no-fund"], cwd);
  run("npm", ["test"], cwd);
  if (project.build) run("npm", ["run", "build"], cwd);
}
console.log("\n=== Node.js single-file logger ===");
run(process.execPath, ["--test", "assignments/node-js/logger.test.cjs"]);
console.log("\nAll coursework checks passed.");
