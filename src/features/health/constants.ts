export const ISSUE_KINDS = ['long', 'short'] as const;
export type IssueKind = (typeof ISSUE_KINDS)[number];

/** What the meal planner does with foods an issue says to avoid. */
export const AVOID_ACTIONS = ['hide', 'warn'] as const;
export type AvoidAction = (typeof AVOID_ACTIONS)[number];

export const FOOD_TIMINGS = ['any', 'before', 'after'] as const;
export type FoodTiming = (typeof FOOD_TIMINGS)[number];
