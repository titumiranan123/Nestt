import assert from "node:assert/strict";
import test from "node:test";
import { similarProductCategoryInRollout } from "../lib/recommendation-rollout.ts";

test("scopes recommendation rollout to the configured category slugs", () => {
  const variable = "SIMILAR_PRODUCTS_ROLLOUT_CATEGORIES";
  const original = process.env[variable];
  try {
    delete process.env[variable];
    assert.equal(similarProductCategoryInRollout("tables"), true);

    process.env[variable] = " sofas-sectionals, chairs-ottomans ";
    assert.equal(similarProductCategoryInRollout("sofas-sectionals"), true);
    assert.equal(similarProductCategoryInRollout("chairs-ottomans"), true);
    assert.equal(similarProductCategoryInRollout("tables"), false);
    assert.equal(similarProductCategoryInRollout("sofas"), false);
    assert.equal(similarProductCategoryInRollout(undefined), false);

    process.env[variable] = " , ";
    assert.equal(similarProductCategoryInRollout("tables"), false);
  } finally {
    if (original === undefined) delete process.env[variable];
    else process.env[variable] = original;
  }
});
