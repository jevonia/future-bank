"use client";

import { useMemo } from "react";
import { createCircleDemoService } from "../../../tests/fixtures/circle-publishing";
import { CircleStudio } from "./CircleStudio";

export function CirclePublishingDemo() {
  const service = useMemo(() => createCircleDemoService(), []);
  return <CircleStudio publishingService={service} previewSession />;
}
