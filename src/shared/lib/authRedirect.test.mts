import { test } from "node:test";
import assert from "node:assert/strict";
import {
  safeReturnPath,
  withReturnParam,
  registerPasswordProblems,
  isValidRegisterPassword,
} from "./authRedirect.ts";

test("accepts same-site relative paths", () => {
  assert.equal(safeReturnPath("/quizzes"), "/quizzes");
  assert.equal(safeReturnPath("/quizzes/12"), "/quizzes/12");
  assert.equal(safeReturnPath("/student/performance?tab=real_exams"), "/student/performance?tab=real_exams");
  assert.equal(safeReturnPath("/attempts/5#q3"), "/attempts/5#q3");
  assert.equal(safeReturnPath("/"), "/");
});

test("rejects empty and missing values", () => {
  assert.equal(safeReturnPath(null), null);
  assert.equal(safeReturnPath(undefined), null);
  assert.equal(safeReturnPath(""), null);
  assert.equal(safeReturnPath("   "), null);
});

test("rejects absolute and protocol-relative URLs", () => {
  assert.equal(safeReturnPath("https://evil.example"), null);
  assert.equal(safeReturnPath("http://evil.example/quizzes"), null);
  assert.equal(safeReturnPath("//evil.example"), null);
  assert.equal(safeReturnPath("javascript:alert(1)"), null);
  assert.equal(safeReturnPath("quizzes"), null);
});

test("rejects backslash and control-character tricks", () => {
  assert.equal(safeReturnPath("/\\evil.example"), null);
  assert.equal(safeReturnPath("/\\/evil.example"), null);
  assert.equal(safeReturnPath("/\tevil"), null);
  assert.equal(safeReturnPath("/quiz\nzes"), null);
});

test("rejects the auth pages themselves", () => {
  assert.equal(safeReturnPath("/login"), null);
  assert.equal(safeReturnPath("/login?redirect=/x"), null);
  assert.equal(safeReturnPath("/register"), null);
  assert.equal(safeReturnPath("/forgot-password"), null);
  assert.equal(safeReturnPath("/reset-password/abc"), null);
  assert.equal(safeReturnPath("/auth/google/callback"), null);
  // ...but not pages that merely start with the same letters
  assert.equal(safeReturnPath("/loginhelp"), "/loginhelp");
});

test("withReturnParam appends an encoded redirect only when present", () => {
  assert.equal(withReturnParam("/register", null), "/register");
  assert.equal(withReturnParam("/register", "/quizzes/1"), "/register?redirect=%2Fquizzes%2F1");
  assert.equal(withReturnParam("/x?a=1", "/q"), "/x?a=1&redirect=%2Fq");
});

test("register password rule matches the backend", () => {
  assert.equal(isValidRegisterPassword("Abcdef1!"), true);
  assert.equal(isValidRegisterPassword("Passw0rd@Long"), true);
  assert.equal(isValidRegisterPassword("a"), false);
  assert.equal(isValidRegisterPassword("Abcde1!"), false); // 7 chars
  assert.equal(isValidRegisterPassword("abcdef1!"), false); // no uppercase
  assert.equal(isValidRegisterPassword("ABCDEF1!"), false); // no lowercase
  assert.equal(isValidRegisterPassword("Abcdefg!"), false); // no digit
  assert.equal(isValidRegisterPassword("Abcdefg1"), false); // no special
  assert.equal(isValidRegisterPassword("Abcdef1#"), false); // # is not allowed
  assert.equal(isValidRegisterPassword("Abc def1!"), false); // space not allowed
});

test("registerPasswordProblems lists exactly what is missing", () => {
  assert.deepEqual(registerPasswordProblems("Abcdef1!"), []);
  assert.deepEqual(registerPasswordProblems("Abcdefg1"), ["one of @ $ ! % * ? &"]);
  assert.equal(registerPasswordProblems("a").length, 4);
  assert.ok(registerPasswordProblems("Abcdef1!#").some((p) => p.startsWith("only letters")));
  for (const pw of ["Abcdef1!", "a", "Abcdef1#", "ABCDEFG1!", "abc", "Aa1!Aa1!Aa1!"]) {
    assert.equal(registerPasswordProblems(pw).length === 0, isValidRegisterPassword(pw), pw);
  }
});

test("loginRedirectHref sends visitors to login and back", async () => {
  const { loginRedirectHref } = await import("./authRedirect.ts");
  assert.equal(loginRedirectHref("/exams/exit-exam/test/42"), "/login?redirect=%2Fexams%2Fexit-exam%2Ftest%2F42");
  assert.equal(loginRedirectHref("/login"), "/login", "never loops back to login");
  assert.equal(loginRedirectHref(null), "/login");
});
