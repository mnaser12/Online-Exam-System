import { environment } from '../../../environments/environment';
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';

@Injectable({ providedIn: 'root' })
export class ExamApiService {
  private http = inject(HttpClient);
  private base = environment.apiBaseUrl;

  getPublicCourses() { return this.http.get<any[]>(`${this.base}/courses/public`); }
  getMyCourses() { return this.http.get<any[]>(`${this.base}/courses/my`); }

  getStudentExams() { return this.http.get<any[]>(`${this.base}/exams/student`); }
  startOrResumeExam(examId: number) { return this.http.post<any>(`${this.base}/attempts/start/${examId}`, {}); }
  saveAnswer(attemptId: number, questionId: number, selectedOption: string) {
    return this.http.put<any>(`${this.base}/attempts/${attemptId}/answer`, { questionId, selectedOption });
  }
  submitExam(attemptId: number, submissionType: 'MANUAL' | 'AUTO', finalAnswers: { questionId: number; selectedOption: string }[]) {
    return this.http.post<any>(`${this.base}/attempts/${attemptId}/submit`, { submissionType, finalAnswers });
  }
  getManagementDashboard() { return this.http.get<any>(`${this.base}/results/dashboard`); }
  getStudentResults() { return this.http.get<any[]>(`${this.base}/results/student`); }
  getAttemptBreakdown(attemptId: number) { return this.http.get<any>(`${this.base}/results/student/${attemptId}`); }

  getQuestions(courseId?: number) {
    let params = new HttpParams();
    if (courseId) params = params.set('courseId', courseId);
    return this.http.get<any[]>(`${this.base}/questionbank`, { params });
  }
  createQuestion(payload: any) { return this.http.post<any>(`${this.base}/questionbank`, payload); }
  updateQuestion(id: number, payload: any) { return this.http.put<any>(`${this.base}/questionbank/${id}`, payload); }
  deleteQuestion(id: number) { return this.http.delete<any>(`${this.base}/questionbank/${id}`); }

  getManagedExams() { return this.http.get<any[]>(`${this.base}/exams/manage`); }
  getExamDetails(examId: number) { return this.http.get<any>(`${this.base}/exams/${examId}`); }
  createExam(payload: any) { return this.http.post<any>(`${this.base}/exams`, payload); }
  updateExam(examId: number, payload: any) { return this.http.put<any>(`${this.base}/exams/${examId}`, payload); }
  assignExamQuestions(examId: number, questions: { questionId: number; questionOrder: number; marks: number }[]) {
    return this.http.post<any>(`${this.base}/exams/${examId}/questions`, { questions });
  }
  updateExamStatus(examId: number, status: 'DRAFT' | 'PUBLISHED' | 'CLOSED') {
    return this.http.patch<any>(`${this.base}/exams/${examId}/status`, null, { params: { status } });
  }

  getManagementAttemptDetails(attemptId: number) { return this.http.get<any>(`${this.base}/results/attempt/${attemptId}`); }
  getExamReport(examId: number) { return this.http.get<any>(`${this.base}/results/exam/${examId}`); }
  toggleResultRelease(examId: number, release: boolean) {
    return this.http.patch<any>(`${this.base}/results/exam/${examId}/release`, null, { params: { release } });
  }

  searchUsers(search?: string, role?: string) {
    let params = new HttpParams();
    if (search) params = params.set('search', search);
    if (role) params = params.set('role', role);
    return this.http.get<any[]>(`${this.base}/adminusers`, { params });
  }
  getStudentHistory(studentId: number) { return this.http.get<any>(`${this.base}/adminusers/${studentId}/history`); }
  enrollStudent(studentId: number, courseId: number) {
    return this.http.post<any>(`${this.base}/adminusers/enroll`, null, { params: { studentId, courseId } });
  }
  unenrollStudent(studentId: number, courseId: number) {
    return this.http.delete<any>(`${this.base}/adminusers/enroll`, { params: { studentId, courseId } });
  }
  setAccountStatus(userId: number, isActive: boolean) {
    return this.http.patch<any>(`${this.base}/adminusers/${userId}/status`, null, { params: { isActive } });
  }
}

