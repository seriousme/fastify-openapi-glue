<h1 align="center">fastify-openapi-glue</h1>

## Improving test performance

Three tips to improve test performance:

### 1. Test handlers

If you have complex behavior in your handlers then you can test that without using the plugin.

### 2. Register the plugin once

Register fastify-openapi-glue once in a shared test helper or beforeAll (or per test file) and reset database/mock/handler state in beforeEach / afterEach.
Reserve per-test fastify.register(openapiGlue, ...) strictly for tests that assert plugin wiring, options, or startup errors.

### 3. Use the 'noValidation' option

By passing `noValidation:true` the plugin will skip trying to validate the schema.
If your specification contains (circular) references you still need to resolve these before passing them to the plugin. A `getResolvedSpec()` helper can ensure you only resolve the refs once, e.g.:

```js
import { Validator } from "@seriousme/openapi-schema-validator";
const validator = new Validator();

let resolvedSpecPromise = null;
async function getResolvedSpec(spec) {
	if (!resolvedSpecPromise) {
		resolvedSpecPromise = (async () => {
			return await validator.resolveRefs(spec);
		})();
	}
	return structuredClone(await resolvedSpecPromise);
}
```
