import { requestJson } from "/js/api/http.js";
export const studentDashboardApi = {
    getDashboard: () => requestJson("/api/student/dashboard"),
    getBorrowHistory: (status = "", page = 0, size = 10) => {
        const params = new URLSearchParams();
        if (status) params.set('status', status);
        params.set('page', page);
        params.set('size', size);
        return requestJson(`/api/borrow-records/my?${params.toString()}`);
    },
    getProfile: () => requestJson("/api/student/profile")
};