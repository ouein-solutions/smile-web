import { NextRequest, NextResponse } from "next/server";
import type { PilotApplicationRecord, ValidationIssue } from "@/lib/domain/pilot-application";
import { requireOpsApiAccess } from "@/lib/auth";
import { listReportingRowsForRetrieval } from "@/lib/reporting";
import { validateOpsFilterPayload } from "@/lib/validation/ops-filter-schema";

interface OpsRetrievalSuccessResponse {
  ok: true;
  applications: PilotApplicationRecord[];
}

interface OpsRetrievalValidationFailureResponse {
  ok: false;
  code: "VALIDATION_FAILED";
  message: string;
  issues: ValidationIssue[];
}

interface OpsRetrievalDependencyFailureResponse {
  ok: false;
  code: "RETRIEVAL_UNAVAILABLE";
  message: string;
}

type OpsRetrievalFailureResponse =
  | OpsRetrievalValidationFailureResponse
  | OpsRetrievalDependencyFailureResponse;

const VALIDATION_FAILURE_MESSAGE = "Retrieval filters failed validation.";
const RETRIEVAL_UNAVAILABLE_MESSAGE = "Temporary retrieval failure.";

const buildQueryPayload = (request: NextRequest): Record<string, string | string[]> => {
  const payload: Record<string, string | string[]> = {};
  const processedKeys = new Set<string>();

  for (const key of request.nextUrl.searchParams.keys()) {
    if (processedKeys.has(key)) {
      continue;
    }

    const values = request.nextUrl.searchParams.getAll(key);
    payload[key] = values.length === 1 ? values[0] : values;
    processedKeys.add(key);
  }

  return payload;
};

const buildValidationFailureResponse = (
  issues: ValidationIssue[]
): NextResponse<OpsRetrievalValidationFailureResponse> =>
  NextResponse.json(
    {
      ok: false,
      code: "VALIDATION_FAILED",
      message: VALIDATION_FAILURE_MESSAGE,
      issues
    },
    { status: 422 }
  );

const buildDependencyFailureResponse = (): NextResponse<OpsRetrievalDependencyFailureResponse> =>
  NextResponse.json(
    {
      ok: false,
      code: "RETRIEVAL_UNAVAILABLE",
      message: RETRIEVAL_UNAVAILABLE_MESSAGE
    },
    { status: 503 }
  );

export async function GET(
  request: NextRequest
): Promise<NextResponse<OpsRetrievalSuccessResponse | OpsRetrievalFailureResponse>> {
  const access = await requireOpsApiAccess(request);
  if (!access.allowed) {
    return access.response as NextResponse<OpsRetrievalFailureResponse>;
  }

  const validation = validateOpsFilterPayload(buildQueryPayload(request));
  if (!validation.ok || !validation.data) {
    return buildValidationFailureResponse(validation.issues);
  }

  try {
    const applications = await listReportingRowsForRetrieval(validation.data);
    return NextResponse.json({
      ok: true,
      applications
    });
  } catch {
    return buildDependencyFailureResponse();
  }
}
