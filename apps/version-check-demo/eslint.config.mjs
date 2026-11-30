import nx from "@nx/eslint-plugin";
import baseConfig from "../../eslint.config.mjs";
import classSections from "../../tools/rules/class-sections.js";

export default [
    ...nx.configs["flat/angular"],
    ...nx.configs["flat/angular-template"],
    ...baseConfig,
    {
        files: [
            "**/*.ts"
        ],
        plugins: {
            "local": {
                rules: {
                    "class-sections": classSections
                }
            }
        },
        rules: {
            "local/class-sections": "error",
            "@angular-eslint/directive-selector": [
                "error",
                {
                    type: "attribute",
                    prefix: "app",
                    style: "camelCase"
                }
            ],
            "@angular-eslint/component-selector": [
                "error",
                {
                    type: "element",
                    prefix: "app",
                    style: "kebab-case"
                }
            ]
        }
    },
    {
        files: [
            "**/*.html"
        ],
        // Override or add rules here
        rules: {}
    }
];
