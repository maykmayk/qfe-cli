import chalk from "chalk";
import figlet from "figlet";
import gradient from "gradient-string";
import boxen from "boxen";

export function showBanner() {
  console.clear();
  
  const logo = figlet.textSync("Q.FRONTENV", { 
    font: "ANSI Shadow",
    horizontalLayout: "full" 
  });
  
  console.log(gradient.cristal.multiline(logo));
  
  console.log(
    boxen(
      chalk.bold.white("⚡ Quantum Frontend Environment ⚡\n") +
      chalk.gray("Build faster · Ship safer · Code smarter"),
      {
        padding: 1,
        margin: 1,
        borderStyle: "double",
        borderColor: "cyan",
        align: "center",
      }
    )
  );
  
  console.log(chalk.gray("─".repeat(50)) + "\n");
}

export const log = {
  info: (msg: string) => console.log(chalk.cyan("▸ ℹ"), chalk.white(msg)),
  success: (msg: string) => console.log(chalk.green("▸ ✔"), chalk.white(msg)),
  warn: (msg: string) => console.log(chalk.yellow("▸ ⚠"), chalk.white(msg)),
  error: (msg: string) => console.log(chalk.red("▸ ✖"), chalk.white(msg)),
};

// Spinner animato per operazioni lunghe
export function spinnerStart(message: string) {
  const frames = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"];
  let i = 0;
  
  const interval = setInterval(() => {
    process.stdout.write(`\r${chalk.cyan(frames[i])} ${chalk.white(message)}`);
    i = (i + 1) % frames.length;
  }, 80);
  
  return interval;
}

export function spinnerStop(interval: NodeJS.Timeout) {
  clearInterval(interval);
  process.stdout.write("\r" + " ".repeat(50) + "\r");
}

// Progress bar ASCII
export function showProgress(task: string, current: number, total: number) {
  const percentage = Math.round((current / total) * 100);
  const barLength = 20;
  const filled = Math.round((percentage / 100) * barLength);
  const empty = barLength - filled;
  
  const bar = chalk.cyan("█".repeat(filled)) + chalk.gray("░".repeat(empty));
  const counter = chalk.gray(`[${current}/${total}]`);
  
  console.log(`${counter} ${bar} ${chalk.white(task)}`);
}

// Animazione di caricamento
export async function loadingAnimation(duration: number = 1000) {
  const frames = [
    "▰▱▱▱▱▱▱",
    "▰▰▱▱▱▱▱",
    "▰▰▰▱▱▱▱",
    "▰▰▰▰▱▱▱",
    "▰▰▰▰▰▱▱",
    "▰▰▰▰▰▰▱",
    "▰▰▰▰▰▰▰"
  ];
  
  for (const frame of frames) {
    process.stdout.write(`\r${chalk.cyan(frame)}`);
    await new Promise(resolve => setTimeout(resolve, duration / frames.length));
  }
  
  process.stdout.write("\r" + " ".repeat(20) + "\r");
}