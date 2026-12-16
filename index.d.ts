/// <reference types="node" />

import type { Validator } from "@seriousme/openapi-schema-validator";
import type {
	FastifyPluginAsync,
	FastifyReply,
	FastifyRequest,
	RouteOptions,
} from "fastify";

type OperationResolver = (
	operationId: string,
	method: string,
	path: string,
) => ((req: FastifyRequest, res: FastifyReply) => void) | RouteOptions;

export interface FastifyOpenapiGlueOptions {
	specification: object | string;
	serviceHandlers?: object;
	/** @deprecated use serviceHandlers field instead */
	service?: object;
	securityHandlers?: object;
	operationResolver?: OperationResolver;
	prefix?: string;
	addEmptySchema?: boolean;
	/**
	 * NOTE:
	 *  This does not enable cookie validation (Fastify core does not support cookie validation).
	 *  This is simply a flag which triggers the addition of cookie schema (from the OpenAPI specification), into the 'schema' property of Fastify Routes options.
	 *  You can then hook Fastify's 'onRoute' event to make use of the schema as you wish.
	 */
	addCookieSchema?: boolean;
	noValidation?: boolean;
	/**
	 * A Validator from @seriousme/openapi-schema-validator to validate the specification with.
	 * A Validator compiles the OpenAPI meta-schema once per OpenAPI version and keeps it,
	 * so passing the same instance to every registration saves recompiling it each time.
	 * Ignored when `noValidation` is true.
	 */
	specValidator?: Validator;
}

declare const fastifyOpenapiGlue: FastifyPluginAsync<FastifyOpenapiGlueOptions>;
declare interface SecurityError extends Error {
	statusCode: number;
	name: string;
	errors: Array<Error>;
}

export default fastifyOpenapiGlue;
export type { SecurityError };
export { fastifyOpenapiGlue };
