import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => ({ query: vi.fn() }));

import { CV_MAX_BYTES, cvObjectKey, cvProblem, submissionProblem } from "./submissions";
import { buildLeadPayload } from "./salesforce";

describe("cvProblem", () => {
  const ok = { name: "Jane Doe CV.pdf", size: 120_000, type: "application/pdf" };
  it("accepts PDF and Word files", () => {
    expect(cvProblem(ok)).toBeNull();
    expect(cvProblem({ name: "cv.docx", size: 1000, type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" })).toBeNull();
    expect(cvProblem({ name: "cv.doc", size: 1000, type: "" })).toBeNull();
  });
  it("rejects empty, oversized and wrong-type files", () => {
    expect(cvProblem({ ...ok, size: 0 })).toMatch(/empty/);
    expect(cvProblem({ ...ok, size: CV_MAX_BYTES + 1 })).toMatch(/4 MB/);
    expect(cvProblem({ name: "evil.exe", size: 10, type: "application/pdf" })).toMatch(/PDF or Word/);
    expect(cvProblem({ name: "cv.pdf", size: 10, type: "text/html" })).toMatch(/PDF or Word/);
  });
});

describe("cvObjectKey", () => {
  it("builds a dated, sanitised key", () => {
    expect(cvObjectKey("Jane  Doe's CV (final).PDF", "uuid-1", new Date("2026-10-11T00:00:00Z"))).toBe("cv/2026/10/uuid-1-jane-doe-s-cv-final-.pdf");
  });
  it("never contains path separators from the file name", () => {
    expect(cvObjectKey("../../etc/passwd.pdf", "u", new Date("2026-01-01T00:00:00Z"))).not.toContain("..");
  });
});

describe("submissionProblem", () => {
  const person = { name: "Jane Doe", email: "jane@example.com", phone: "+971 4 388 3099" };

  it("accepts a contact or an enquiry that has a name, a valid email address and a phone number", () => {
    for (const type of ["contact", "enquiry"]) expect(submissionProblem(person, type)).toBeNull();
    // Spaces, brackets and dashes do not make a number unusable.
    expect(submissionProblem({ ...person, phone: "(+971) 4-388-3099" }, "contact")).toBeNull();
  });

  it("refuses a contact or an enquiry without a usable phone number", () => {
    for (const phone of [undefined, "", "   ", "12345", "call me"]) {
      expect(submissionProblem({ ...person, phone }, "contact")).toMatch(/phone/);
      expect(submissionProblem({ ...person, phone }, "enquiry")).toMatch(/phone/);
    }
    // Only a job application and a newsletter sign-up may leave the number out — anything else,
    // including a type that is not known here, is treated as a contact form.
    for (const type of [undefined, "", "partner"]) expect(submissionProblem({ name: person.name, email: person.email }, type)).toMatch(/phone/);
  });

  it("needs the name and a valid email address on every kind of submission", () => {
    expect(submissionProblem({ ...person, name: " " }, "career")).toMatch(/name/);
    expect(submissionProblem({ ...person, email: undefined }, "newsletter")).toMatch(/email/);
    expect(submissionProblem({ ...person, email: "jane@" }, "career")).toMatch(/email/);
  });

  it("does not ask for a phone number on a job application or a newsletter sign-up", () => {
    expect(submissionProblem({ name: person.name, email: person.email }, "career")).toBeNull();
    expect(submissionProblem({ name: person.name, email: person.email }, "newsletter")).toBeNull();
  });
});

describe("buildLeadPayload", () => {
  it("splits first/last name and includes context in the description", () => {
    const p = buildLeadPayload({ name: "Jane Q Doe", email: "j@x.co", phone: "+971", type: "enquiry", subject: "Hello", message: "Body", source: "contact-us" });
    expect(p).toMatchObject({ FirstName: "Jane", LastName: "Q Doe", Email: "j@x.co", Phone: "+971", LeadSource: "Web" });
    expect(p.Description).toBe("Type: enquiry\nSubject: Hello\nSource: contact-us\nBody");
  });
  it("handles a single-word name and omits empty optional fields", () => {
    const p = buildLeadPayload({ name: "Madonna", email: "m@x.co", type: "contact" });
    expect(p.LastName).toBe("Madonna");
    expect(p).not.toHaveProperty("FirstName");
    expect(p).not.toHaveProperty("Phone");
  });
});
