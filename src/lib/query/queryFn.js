import axiosinstance from "../../axios";

const asList = (v) => (Array.isArray(v) ? v : v === undefined || v === null || v === "" ? [] : [v]);

/**
 * The multi-value filters (position, grades, class year, college) are sent the way the API reads them:
 * one repeated query parameter per value, e.g. position=QB&position=WR.
 */
export const getAthlete = async ({
  page = 1,
  itemsPerPage = 10,
  search,
  positions,
  personalGrades,
  footballGrades,
  schoolIds,
  gradYears,
  isActive,
  selectedCity,
  selectedState,
  sortBy,
  sortOrder,
}) => {
  const params = new URLSearchParams();
  params.set("page", String(page));
  params.set("limit", String(itemsPerPage));
  if (search) params.set("search", search);
  asList(positions).forEach((v) => params.append("position", v));
  asList(personalGrades).forEach((v) => params.append("personalPiScore", v));
  asList(footballGrades).forEach((v) => params.append("footballPiScore", v));
  asList(schoolIds).forEach((v) => params.append("school", v));
  asList(gradYears).forEach((v) => params.append("gradYear", v));
  if (isActive === true || isActive === false) params.set("active", String(isActive));
  if (selectedState) params.set("state", selectedState);
  if (selectedCity) params.set("city", selectedCity);
  if (sortBy) params.set("sortBy", sortBy);
  if (sortOrder) params.set("sortOrder", sortOrder);
  const res = await axiosinstance.get(`/athlete/user/list?${params}`);
  return res?.data;
};

/**
 * CSV of the athletes the list is showing: same filters as getAthlete (arrays in the JSON body),
 * or only the ticked rows when `ids` is given. Resolves to the CSV text.
 */
export const exportAthletesCsv = async ({
  search,
  positions,
  personalGrades,
  footballGrades,
  schoolIds,
  gradYears,
  isActive,
  selectedCity,
  selectedState,
  ids,
}) => {
  const body = {};
  if (search) body.search = search;
  if (asList(positions).length) body.position = asList(positions);
  if (asList(personalGrades).length) body.personalPiScore = asList(personalGrades);
  if (asList(footballGrades).length) body.footballPiScore = asList(footballGrades);
  if (asList(schoolIds).length) body.school = asList(schoolIds);
  if (asList(gradYears).length) body.gradYear = asList(gradYears);
  if (isActive === true || isActive === false) body.active = String(isActive);
  if (selectedState) body.state = selectedState;
  if (selectedCity) body.city = selectedCity;
  if (asList(ids).length) body.athletes = asList(ids);
  try {
    const res = await axiosinstance.post("/athlete/export/csv", body, { responseType: "blob", timeout: 120000 });
    return res?.data;
  } catch (error) {
    // With responseType "blob" the API's JSON error arrives as a Blob: unwrap its message.
    const data = error?.response?.data;
    if (data instanceof Blob) {
      try {
        error.apiMessage = JSON.parse(await data.text())?.message;
      } catch {
        /* not JSON: keep the generic message */
      }
    } else {
      error.apiMessage = data?.message;
    }
    throw error;
  }
};

export const getSchool = async ({
  page = 1,
  itemsPerPage = 10,
  searchTerm,
  sort = false,
}) => {
  let url = `/school?page=${page}&limit=${itemsPerPage}&search=${searchTerm}&sortBy=name&sortOrder=asc`;

  // if (sort) {
  //   url += `&sortBy=name&sortOrder=asc`;
  // }

  const res = await axiosinstance.get(url);
  return res?.data;
};

export const getAtheleteById = async (id) => {
  const res = await axiosinstance.get(`/athlete/${id}`);
  return res?.data?.data;
};
export const getAtheleteSave = async ({
  page = 1,
  itemsPerPage = 10,
  search = "",
  sortBy,
  sortOrder,
} = {}) => {
  let url = `/user/athlete/save?page=${page}&limit=${itemsPerPage}`;
  if (search) {
    url += `&search=${encodeURIComponent(search)}`;
  }
  if (sortBy) {
    url += `&sortBy=${encodeURIComponent(sortBy)}`;
  }
  if (sortOrder) {
    url += `&sortOrder=${encodeURIComponent(sortOrder)}`;
  }
  const res = await axiosinstance.get(url);
  return res?.data;
};
export const getProfile = async () => {
  const res = await axiosinstance.get(`/user/me`);
  return res?.data?.data;
};
export const getNotification = async ({ page = 1, itemsPerPage = 10 }) => {
  const res = await axiosinstance.get(
    `/notification/me?page=${page}&limit=${itemsPerPage}`,
  );
  return res?.data;
};
export const getNotificationCount = async () => {
  const res = await axiosinstance.get(`/notification/count`);
  return res?.data?.data;
};
