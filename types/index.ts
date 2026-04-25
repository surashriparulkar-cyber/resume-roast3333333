export interface Improvement {
  number: number;
  title: string;
  before: string;
  after: string;
}

export interface RoastResponse {
  roast: string;
  score: {
    overall: number;
    breakdown: {
      clarity: number;
      impact: number;
      formatting: number;
      keywords: number;
      ats: number;
    };
  };
  improvements: Improvement[];
  vibe: string;
}
