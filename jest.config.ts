import type { Config } from "jest";

const config: Config = {
    testEnvironment: "jsdom",
    testTimeout: 20000,
    setupFilesAfterEnv: ["<rootDir>/jest.setup.ts"],
    transform: {
        "^.+\\.(ts|tsx)$": ["ts-jest", { tsconfig: { jsx: "react-jsx" } }],
    },
    moduleNameMapper: {
        "^@/(.*)$": "<rootDir>/src/$1",
        "\\.(css|scss|sass)$": "<rootDir>/__mocks__/fileMock.ts",
    },
    testMatch: ["**/__tests__/**/*.test.(ts|tsx)"],
    testPathIgnorePatterns: ["/node_modules/", "/e2e/"],
    collectCoverageFrom: [
        "src/**/*.{ts,tsx}",
        "!src/**/*.d.ts",
        "!src/components/ui/**",
        "!src/components/layout/splash/**",
    ],
    coverageDirectory: "coverage",
    coverageReporters: ["text-summary", "html", "lcov", "json-summary"],
    coverageThreshold: {
        global: {
            lines: 70,
            statements: 70,
        },
    },
};

export default config;
