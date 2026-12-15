
const bcrypt = require("bcryptjs");
const readline = require("readline/promises");

async function main() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  const password = await rl.question("Enter your new admin password: ");
  rl.close();

  if (password.length < 8) {
    console.log("Password must contain at least 8 characters.");
    process.exit(1);
  }

  const hash = await bcrypt.hash(password, 12);

  console.log("\nGenerated password hash:\n");
  console.log(hash);
}

main();
