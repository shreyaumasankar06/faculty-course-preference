import bcrypt from "bcrypt";

async function generate() {
  const password = "newadmin123"; // change this
  const hash = await bcrypt.hash(password, 10);
  console.log(hash);
}

generate();