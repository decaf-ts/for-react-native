jest.mock("../../src/engine/ValidationFactory", () => ({
	ValidatorFactory: { validatorsFromProps: () => undefined },
}));

jest.mock("../../src/engine/types", () => ({}));

import { RnFormService } from "../../src/engine/RnFormService";
import { OperationKeys } from "@decaf-ts/db-decorators";

function makeForm(values: Record<string, unknown> = {}): RnFormService {
	const form = Object.create(RnFormService.prototype) as RnFormService;
	(form as unknown as Record<string, unknown>)["formId"] = "rn-hidden-form";
	(form as unknown as Record<string, unknown>)["controls"] = new Map();
	(form as unknown as Record<string, unknown>)["formMethods"] = {
		getValues: () => values,
	};
	return form;
}

function field(
	name: string,
	extra: Record<string, unknown> = {}
): Record<string, unknown> {
	return { name, path: name, type: "text", ...extra };
}

describe("RnFormService hidden field participation (Option B)", () => {
	it("skips a hidden boolean field by default", () => {
		const form = makeForm();
		form.addFormControl(
			field("hiddenRequired", { hidden: true, required: true }) as never
		);

		expect(form.getControl("hiddenRequired")).toBeUndefined();
		expect(
			(form as unknown as { controls: Map<string, unknown> }).controls.has(
				"hiddenRequired"
			)
		).toBe(false);
		expect(form.getParsedData()).not.toHaveProperty("hiddenRequired");
	});

	it("still registers visible fields and legacy operation-gated fields", () => {
		const form = makeForm();
		form.addFormControl(field("always") as never);
		form.addFormControl(field("opGated", { hidden: ["create"] }) as never);

		expect(form.getControl("always")).toBeDefined();
		expect(form.getControl("opGated")).toBeDefined();
	});

	it("includes a hidden field when includeHidden is set", () => {
		const form = makeForm({ hiddenRequired: "kept" });
		form.addFormControl(
			field("hiddenRequired", {
				hidden: true,
				required: true,
				includeHidden: true,
			}) as never
		);

		expect(form.getControl("hiddenRequired")).toBeDefined();
		expect(form.getParsedData()["hiddenRequired"]).toBe("kept");
	});

	it("resolves hidden ancestors and preserves the opt-in inheritance", () => {
		expect(RnFormService.resolvesHidden({ hidden: true })).toBe(true);
		expect(RnFormService.resolvesHidden({}, true)).toBe(true);
		expect(RnFormService.resolvesHidden({ includeHidden: true }, true)).toBe(
			false
		);
		expect(
			RnFormService.resolvesHidden({ hidden: [OperationKeys.CREATE] })
		).toBe(false);
		expect(RnFormService.resolvesHidden({ hidden: false }, false, false)).toBe(
			true
		);
	});
});
