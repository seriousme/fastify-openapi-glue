import { test } from "node:test";
import { Validator } from "@seriousme/openapi-schema-validator";
import Fastify from "fastify";
import fastifyOpenapiGlue from "../index.js";
import { Service } from "./service.js";
import noRefsSpec from "./test-openapi.v3.content.json" with { type: "json" };
import testSpec from "./test-openapi.v3.json" with { type: "json" };

const serviceHandlers = new Service();

process.on("warning", (warning) => {
	if (warning.name === "FastifyWarning") {
		throw new Error(`Fastify generated a warning: ${warning}`);
	}
});

async function register(opts) {
	const fastify = Fastify();
	fastify.register(fastifyOpenapiGlue, { serviceHandlers, ...opts });
	await fastify.ready();
	return fastify;
}

test("a specValidator is used to validate the specification", async (t) => {
	const specValidator = new Validator();
	const validateSpy = t.mock.method(specValidator, "validate");
	const fastify = await register({ specification: testSpec, specValidator });

	t.assert.equal(validateSpy.mock.callCount(), 1);
	const res = await fastify.inject({ method: "GET", url: "/pathParam/2" });
	t.assert.equal(res.statusCode, 200);
});

test("a specValidator compiles the meta-schema once across registrations", async (t) => {
	const specValidator = new Validator();
	await register({ specification: testSpec, specValidator });
	const compiled = specValidator.ajvValidators["3.0"];
	t.assert.equal(typeof compiled, "function");

	await register({ specification: testSpec, specValidator });
	t.assert.equal(specValidator.ajvValidators["3.0"], compiled);
});

test("concurrent registrations sharing a specValidator get their own specification", async (t) => {
	const specValidator = new Validator();
	const otherSpec = structuredClone(testSpec);
	otherSpec.paths = { "/other/{id}": otherSpec.paths["/pathParam/{id}"] };

	const [first, second] = await Promise.all([
		register({ specification: testSpec, specValidator }),
		register({ specification: otherSpec, specValidator }),
	]);

	t.assert.equal(
		(await first.inject({ method: "GET", url: "/pathParam/2" })).statusCode,
		200,
	);
	t.assert.equal(
		(await first.inject({ method: "GET", url: "/other/2" })).statusCode,
		404,
	);
	t.assert.equal(
		(await second.inject({ method: "GET", url: "/pathParam/2" })).statusCode,
		404,
	);
	t.assert.equal(
		(await second.inject({ method: "GET", url: "/other/2" })).statusCode,
		200,
	);
});

test("a specValidator still rejects an invalid specification", async (t) => {
	const specValidator = new Validator();
	await t.assert.rejects(register({ specification: {}, specValidator }), {
		message:
			"'specification' parameter must contain a valid specification of a supported OpenApi version",
	});
	// a failed validation does not block later registrations
	await register({ specification: testSpec, specValidator });
});

test("a specValidator is not used with noValidation", async (t) => {
	const specValidator = new Validator();
	const validateSpy = t.mock.method(specValidator, "validate");
	await register({
		specification: noRefsSpec,
		specValidator,
		noValidation: true,
	});
	t.assert.equal(validateSpy.mock.callCount(), 0);
});

test("a specValidator that is not an object throws an error", async (t) => {
	await t.assert.rejects(
		register({ specification: testSpec, specValidator: "validator" }),
		{ message: "'specValidator' parameter must refer to an object" },
	);
});

test("a specValidator without validate and resolveRefs throws an error", async (t) => {
	const message =
		"'specValidator' parameter must be a Validator from @seriousme/openapi-schema-validator";
	await t.assert.rejects(
		register({ specification: testSpec, specValidator: {} }),
		{ message },
	);
	await t.assert.rejects(
		register({
			specification: testSpec,
			specValidator: { validate: () => {} },
		}),
		{ message },
	);
});
