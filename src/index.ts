import { Command } from "commander";
import { showBanner } from "./utils/log";
import { handleNewProject } from "./command/new";

const program = new Command();

showBanner();

program
  .name("qfe")
  .description("Quantum Frontend Environment CLI")
  .version("0.1.0");

program
  .command("new")
  .description("Create a new Q.FE project")
  .action(handleNewProject);

program.parse();
