import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';

@Injectable({ providedIn: 'root' })
export class ExamApiService {
  private http = inject(HttpClient);
  private readonly baseUrl = 'http://localhost:5135/api';

  getPublicCourses() { return this.http.get<any[]>(`${this.baseUrl}/courses/public`); }
  getMyCourses() { return this.http.get<any[]>(`${this.baseUrl}/courses/my`); }

  getStudentExams() { return this.http.get<any[]>(`${this.baseUrl}/exams/student`); }
  startOrResumeExam(examId: number) { return this.http.post<any>(`${this.baseUrl}/attempts/start/${examId}`, {}); }
  saveAnswer(attemptId: number, questionId: number, selectedOption: string | null) {
    return this.http.put<any>(`${this.baseUrl}/attempts/${attemptId}/answer`, { questionId, selectedOption });
  }
  submitExam(attemptId: number, submissionType: 'MANUAL' | 'AUTO', finalAnswers: any[]) {
    return this.http.post<any>(`${this.baseUrl}/attempts/${attemptId}/submit`, { submissionType, finalAnswers });
  }

  getStudentResults() { return this.http.get<any[]>(`${this.baseUrl}/results/student`); }
  getAttemptBreakdown(attemptId: number) { return this.http.get<any>(`${this.baseUrl}/results/student/${attemptId}`); }

  getQuestions(courseId?: number) {
    let params = new HttpParams();
    if (courseId) params = params.set('courseId', courseId);
    return this.http.get<any[]>(`${this.baseUrl}/questionbank`, { params });
  }
  createQuestion(payload: any) { return this.http.post<any>(`${this.baseUrl}/questionbank`, payload); }
  updateQuestion(id: number, payload: any) { return this.http.put<any>(`${this.baseUrl}/questionbank/${id}`, payload); }
  deleteQuestion(id: number) { return this.http.delete<any>(`${this.baseUrl}/questionbank/${id}`); }

  getManagedExams(courseId?: number) {
    let params = new HttpParams();
    if (courseId) params = params.set('courseId', courseId);
    return this.http.get<any[]>(`${this.baseUrl}/exams/manage`, { params });
  }
  getExamDetails(examId: number) { return this.http.get<any>(`${this.baseUrl}/exams/${examId}`); }
  createExam(payload: any) { return this.http.post<any>(`${this.baseUrl}/exams`, payload); }
  assignExamQuestions(examId: number, questions: { questionId: number; questionOrder: number; marks: number }[]) {
    return this.http.post<any>(`${this.baseUrl}/exams/${examId}/questions`, { questions });
  }
  updateExamStatus(examId: number, status: 'DRAFT' | 'PUBLISHED' | 'CLOSED') {
    return this.http.patch<any>(`${this.baseUrl}/exams/${examId}/status?status=${status}`, {});
  }

  getExamReport(examId: number) { return this.http.get<any>(`${this.baseUrl}/results/exam/${examId}`); }
  toggleResultRelease(examId: number, release: boolean) {
    return this.http.patch<any>(`${this.baseUrl}/results/exam/${examId}/release?release=${release}`, {});
  }

  searchUsers(search?: string, role?: string) {
    let params = new HttpParams();
    if (search) params = params.set('search', search);
    if (role) params = params.set('role', role);
    return this.http.get<any[]>(`${this.baseUrl}/adminusers`, { params });
  }
  enrollStudent(studentId: number, courseId: number) {
    return this.http.post<any>(`${this.baseUrl}/adminusers/enroll?studentId=${studentId}&courseId=${courseId}`, {});
  }
  unenrollStudent(studentId: number, courseId: number) {
    return this.http.delete<any>(`${this.baseUrl}/adminusers/enroll?studentId=${studentId}&courseId=${courseId}`);
  }
  setAccountStatus(userId: number, isActive: boolean) {
    return this.http.patch<any>(`${this.baseUrl}/adminusers/${userId}/status?isActive=${isActive}`, {});
  }
}
