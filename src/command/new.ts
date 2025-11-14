import inquirer from "inquirer";
import fs from "fs-extra";
import path from "path";
import { execa } from "execa";
import { log, spinnerStart, spinnerStop, showProgress } from "../utils/log";
import chalk from "chalk";

const TEMPLATE_PATH = path.resolve("src", "templates");

async function copyTemplate(templateName: string, destination: string) {
  const templateDir = path.join(TEMPLATE_PATH, templateName);
  await fs.copy(templateDir, destination, {
    overwrite: true,
    filter: (src) => !src.endsWith("package.json"),
  });
}

export async function handleNewProject() {
  const answers = await inquirer.prompt([
    {
      type: "input",
      name: "name",
      message: chalk.bold.cyan("⚡ Project name:"),
      default: "my-app",
      prefix: chalk.gray("▸"),
      transformer: (input: string) => chalk.magenta(input),
    },
    {
      type: "list",
      name: "language",
      message: chalk.bold.cyan("📝 Select language:"),
      choices: [
        { name: chalk.blue("TypeScript") + chalk.gray(" (recommended)"), value: "TypeScript" },
        { name: chalk.yellow("JavaScript"), value: "JavaScript" },
      ],
      default: "TypeScript",
      prefix: chalk.gray("▸"),
    },
    {
      type: "list",
      name: "framework",
      message: chalk.bold.cyan("⚙️  Choose framework:"),
      choices: [
        { name: chalk.blue("Next.js") + chalk.gray(" - Full-stack React"), value: "Next.js" },
        { name: chalk.yellow("Vite") + chalk.gray(" - Lightning fast"), value: "Vite" },
      ],
      default: "Next.js",
      prefix: chalk.gray("▸"),
    },
    {
      type: "confirm",
      name: "tailwind",
      message: chalk.bold.cyan("🎨 Include Tailwind CSS?"),
      default: true,
      prefix: chalk.gray("▸"),
    },
    {
      type: "confirm",
      name: "storybook",
      message: chalk.bold.cyan("📖 Include Storybook (for component docs)?"),
      default: true,
      prefix: chalk.gray("▸"),
    },
    {
      type: "list",
      name: "apiLayer",
      message: chalk.bold.cyan("🔌 API layer:"),
      choices: [
        { name: chalk.blue("Zod") + chalk.gray(" - Typed validation"), value: "Zod (typed validation)" },
        { name: chalk.yellow("Axios") + chalk.gray(" - Simple requests"), value: "Axios (simple requests)" },
        { name: chalk.gray("None"), value: "None" },
      ],
      default: "Zod (typed validation)",
      prefix: chalk.gray("▸"),
    },
    {
      type: "confirm",
      name: "git",
      message: chalk.bold.cyan("📦 Initialize Git repository?"),
      default: true,
      prefix: chalk.gray("▸"),
    },
  ]);

  const projectDir = path.resolve(process.cwd(), answers.name);
  const baseTemplate = path.join(TEMPLATE_PATH, "base");
  const nextTemplate = path.join(TEMPLATE_PATH, "next");
  const viteTemplate = path.join(TEMPLATE_PATH, "vite");

  console.log(chalk.cyan("\n╔═══════════════════════════════════════╗"));
  console.log(chalk.cyan("║") + chalk.bold.white("     INITIATING PROJECT BUILD...     ") + chalk.cyan("║"));
  console.log(chalk.cyan("╚═══════════════════════════════════════╝\n"));

  // 🧩 1. Controllo esistenza cartella
  if (fs.existsSync(projectDir)) {
    log.error("Directory already exists!");
    process.exit(1);
  }

  showProgress("Creating project structure", 1, 6);
  await fs.mkdir(projectDir);
  await new Promise(resolve => setTimeout(resolve, 300));

  // 🧩 2. Copia base template
  showProgress("Copying base template", 2, 6);
  await fs.copy(baseTemplate, projectDir);
  await new Promise(resolve => setTimeout(resolve, 300));

  // 🧩 3. Copia framework template
  showProgress(`Installing ${answers.framework}`, 3, 6);

  if (answers.framework === "Next.js") {
    await fs.copy(nextTemplate, projectDir, { overwrite: true });

    // 🔧 Fix automatico: rinomina next.config.ts → next.config.js per compatibilità con Next 14
    const configTs = path.join(projectDir, "next.config.ts");
    const configJs = path.join(projectDir, "next.config.js");

    if (await fs.pathExists(configTs)) {
      await fs.move(configTs, configJs, { overwrite: true });
      await fs.writeFile(
        configJs,
        `/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
};

module.exports = nextConfig;
`
      );
    }
  } else if (answers.framework === "Vite") {
    await fs.copy(viteTemplate, projectDir, { overwrite: true });
  }

  await new Promise(resolve => setTimeout(resolve, 300));

  // 🧩 4. Merge package.json
  showProgress("Configuring package.json", 4, 6);
  const basePkg = await fs.readJSON(path.join(baseTemplate, "package.json"));

  // 👉 calcolo script dinamico PRIMA della creazione dell’oggetto
  let devScript =
    answers.framework === "Next.js"
      ? "next dev -p 3000"
      : "vite";

  if (answers.storybook) {
    devScript =
      answers.framework === "Next.js"
        ? 'concurrently -k -n next,sb -c "auto" "next dev -p 3000" "storybook dev -p 6006"'
        : 'concurrently -k -n vite,sb -c "auto" "vite" "storybook dev -p 6006"';
  }

  const baseScripts =
    answers.framework === "Next.js"
      ? { build: "next build", start: "next start" }
      : { build: "vite build", preview: "vite preview" };

  const projectPkg = {
    ...basePkg,
    name: answers.name,
    scripts: {
      dev: devScript,
      ...baseScripts,
    },
    dependencies: {},
    devDependencies: {},
  };

  // === Optional: Storybook setup ===
  if (answers.storybook) {
    projectPkg.devDependencies = {
      ...projectPkg.devDependencies,
      concurrently: "^8.2.2",
      "@storybook/react": "^8.6.14",
      "@storybook/addon-essentials": "^8.6.14",
      "@storybook/addon-interactions": "^8.6.14",
      "@storybook/test": "^8.6.14",
      ...(answers.framework === "Next.js"
        ? { "@storybook/nextjs": "^8.6.14" }
        : { "@storybook/react-vite": "^8.6.14" }),
    };

    projectPkg.scripts = {
      ...projectPkg.scripts,
      storybook: "storybook dev -p 6006",
      "build-storybook": "storybook build",
    };

    // === Generate .storybook dynamically ===
    const storybookDir = path.join(projectDir, ".storybook");
    await fs.ensureDir(storybookDir);

    const frameworkPackage =
      answers.framework === "Next.js" ? "@storybook/nextjs" : "@storybook/react-vite";

    // main.ts
    await fs.writeFile(
      path.join(storybookDir, "main.ts"),
      `
      import type { StorybookConfig } from "${frameworkPackage}";
      const config: StorybookConfig = {
        framework: {
          name: "${frameworkPackage}",
          options: {},
        },
        stories: ["../src/**/*.mdx", "../src/**/*.stories.@(js|jsx|ts|tsx)"],
        addons: ["@storybook/addon-essentials", "@storybook/addon-interactions"],
      };
      export default config;
    `
    );

    // preview.ts
    await fs.writeFile(
      path.join(storybookDir, "preview.ts"),
      `
      import type { Preview } from "@storybook/react";
      const preview: Preview = {
        parameters: {
          actions: { argTypesRegex: "^on[A-Z].*" },
          controls: {
            matchers: {
              color: /(background|color)$/i,
              date: /Date$/,
            },
          },
        },
      };
      export default preview;
    `
    );
  }

  // === Optional: Axios setup ===
  if (answers.apiLayer.startsWith("Axios")) {
    log.info("Adding Axios API client...");
    projectPkg.dependencies = {
      ...projectPkg.dependencies,
      axios: "^1.7.7",
    };

    const apiDir = path.join(projectDir, "src", "lib", "api");
    await fs.ensureDir(apiDir);
    await fs.writeFile(
      path.join(apiDir, "axiosClient.ts"),
      `
        import axios from "axios";

        export const api = axios.create({
          baseURL: import.meta.env.VITE_API_URL || "/api",
          timeout: 8000,
        });

        // Example usage:
        // const res = await api.get("/health");
        `
    );
  }

  if (answers.framework === "Next.js") {
    projectPkg.dependencies = {
      next: "14.2.13",
      react: "18.3.1",
      "react-dom": "18.3.1",
      ...(answers.tailwind ? { tailwindcss: "^4.0.0", "@tailwindcss/postcss": "^4.0.0" } : {}),
      ...(answers.apiLayer.startsWith("Zod") ? { zod: "^3.23.8" } : {}),
    };
    projectPkg.devDependencies = {
      typescript: "^5.9.3",
      "@types/react": "^18.3.11",
      "@types/node": "^20.12.14",
    };
  }

  if (answers.storybook) {
    projectPkg.scripts.dev =
      answers.framework === "Next.js"
        ? 'concurrently -k -n next,sb -c "auto" "next dev -p 3000" "storybook dev -p 6006"'
        : 'concurrently -k -n vite,sb -c "auto" "vite" "storybook dev -p 6006"';

    projectPkg.devDependencies = {
      ...projectPkg.devDependencies,
      concurrently: "^8.2.2",
      "@storybook/react": "^8.6.14",
      "@storybook/addon-essentials": "^8.6.14",
      "@storybook/addon-interactions": "^8.6.14",
      "@storybook/test": "^8.6.14",
      ...(answers.framework === "Next.js"
        ? { "@storybook/nextjs": "^8.6.14" }
        : { "@storybook/react-vite": "^8.6.14" }),
    };
  }

  if (answers.framework === "Vite") {
    projectPkg.dependencies = {
      react: "^19.0.0",
      "react-dom": "^19.0.0",
      ...(answers.apiLayer.startsWith("Axios") ? { axios: "^1.7.7" } : {}),
    };
    projectPkg.devDependencies = {
      vite: "^5.4.0",
      "@vitejs/plugin-react": "^4.2.0",
      ...(answers.language === "TypeScript"
        ? { typescript: "^5.9.3", "@types/react": "^19.2.3" }
        : {}),
    };
  }

  await fs.writeJSON(path.join(projectDir, "package.json"), projectPkg, { spaces: 2 });
  await new Promise(resolve => setTimeout(resolve, 300));

  // 🧩 5. Installa dipendenze
  showProgress("Installing dependencies", 5, 6);
  const spinner = spinnerStart("Downloading packages...");
  await execa("pnpm", ["install"], { cwd: projectDir });
  spinnerStop(spinner);
  await new Promise(resolve => setTimeout(resolve, 300));

  // 🧩 6. Init Git (opzionale)
  if (answers.git) {
    showProgress("Initializing Git repository", 6, 6);
    await execa("git", ["init"], { cwd: projectDir });
    await new Promise(resolve => setTimeout(resolve, 300));
  } else {
    showProgress("Finalizing setup", 6, 6);
    await new Promise(resolve => setTimeout(resolve, 300));
  }

  console.log(chalk.green("\n╔═══════════════════════════════════════╗"));
  console.log(chalk.green("║") + chalk.bold.white("     ✨ BUILD COMPLETE ✨           ") + chalk.green("║"));
  console.log(chalk.green("╚═══════════════════════════════════════╝\n"));

  log.success(`Project "${chalk.bold.magenta(answers.name)}" created successfully!`);

  console.log(chalk.cyan("\n┌─────────────────────────────────────┐"));
  console.log(chalk.cyan("│") + chalk.bold.white("         NEXT STEPS                 ") + chalk.cyan("│"));
  console.log(chalk.cyan("├─────────────────────────────────────┤"));
  console.log(chalk.cyan("│") + chalk.gray("  1. ") + chalk.white(`cd ${answers.name}`) + "                 ");
  console.log(chalk.cyan("│") + chalk.gray("  2. ") + chalk.white("pnpm dev") + "                       ");
  console.log(chalk.cyan("└─────────────────────────────────────┘\n"));
}