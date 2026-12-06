import labegStyle from "@labeg/code-style";

/** @type {import("eslint").Linter.Config} */
export default [
    ...labegStyle,
    {
        rules: {
            "class-methods-use-this": "off",
            "@typescript-eslint/class-methods-use-this": "off"
        }
    },
    {
        files: ["tests/**/*.spec.ts"],
        rules: {
            "@typescript-eslint/no-floating-promises": [
                "error",
                {
                    allowForKnownSafeCalls: [
                        { from: "package", name: "describe", package: "node:test" },
                        { from: "package", name: "it", package: "node:test" }
                    ]
                }
            ]
        }
    }
];
