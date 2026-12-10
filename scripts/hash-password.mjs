#!/usr/bin/env node
import { randomBytes, scryptSync } from "node:crypto";
import readline from "node:readline";

const KEY_LENGTH = 64;

function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const derivedKey = scryptSync(password, salt, KEY_LENGTH).toString("hex");
  return `${salt}:${derivedKey}`;
}

function promptPassword(query) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      terminal: process.stdin.isTTY,
    });

    if (process.stdin.isTTY) {
      // Mask typed characters when running in an interactive terminal
      rl._writeToOutput = function writeToOutput(stringToWrite) {
        if (rl.stdoutMuted) {
          rl.output.write("*");
        } else {
          rl.output.write(stringToWrite);
        }
      };
      rl.stdoutMuted = false;
      rl.question(query, (answer) => {
        rl.stdoutMuted = false;
        process.stdout.write("\n");
        rl.close();
        resolve(answer);
      });
      rl.stdoutMuted = true;
    } else {
      rl.question("", (answer) => {
        rl.close();
        resolve(answer);
      });
    }
  });
}

async function main() {
  let password = process.argv[2];

  if (!password) {
    password = await promptPassword("Masukkan password yang ingin di-hash: ");
  }

  if (!password || password.length === 0) {
    console.error("Error: Password tidak boleh kosong.");
    process.exit(1);
  }

  const hash = hashPassword(password);
  console.log("\nPassword hash berhasil dibuat:");
  console.log(hash);
  console.log("\nTambahkan ke file .env Anda:");
  console.log(`AUTH_PASSWORD_HASH=${hash}\n`);
}

main();
