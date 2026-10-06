// Test double for @shared/lib/apiClient — the alias loader redirects that
// specifier here, so hook code under test talks to these stubs. Each test
// assigns the fixture functions it needs (typically returning manually
// resolved deferred promises to simulate in-flight requests).

async function notStubbed(name) {
  throw new Error(`apiClient stub: ${name} was not stubbed for this test`);
}

/**
 * @typedef {Object} ApiClientFixtures
 * @property {(...args: any[]) => Promise<any>} getDepartmentExams
 * @property {(...args: any[]) => Promise<any>} list
 */

/** @type {ApiClientFixtures} */
export const fixtures = {
  /** (id) => Promise<{ department, exams }> */
  getDepartmentExams: (...args) => notStubbed("index.getDepartmentExams"),

  /** (params: { page, department_id }) => Promise<{ data }> */
  list: (...args) => notStubbed("studyMaterials.list"),
};

export const apiClient = {
  index: {
    getDepartmentExams: (...args) => fixtures.getDepartmentExams(...args),
  },
  studyMaterials: {
    list: (...args) => fixtures.list(...args),
  },
};
