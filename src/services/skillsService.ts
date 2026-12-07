import type { ApiSuccessResponse } from '../types/api.types';
import type {
  CreateTenantSkillPayload,
  FormattedTenantSkill,
  TenantSkillDetailResult,
  UpdateTenantSkillPayload
} from '../types/tenant.types';
import { apiClient } from './apiClient';

export const skillsService = {
  async listSkills(): Promise<FormattedTenantSkill[]> {
    const response = await apiClient.get<
      ApiSuccessResponse<{ skills: FormattedTenantSkill[] }>
    >('/tenants/skills');
    return response.data.data.skills;
  },

  async getSkillDetail(skillId: string): Promise<TenantSkillDetailResult> {
    const response = await apiClient.get<
      ApiSuccessResponse<TenantSkillDetailResult>
    >(`/tenants/skills/${encodeURIComponent(skillId)}`);
    return response.data.data;
  },

  async createSkill(
    payload: CreateTenantSkillPayload
  ): Promise<FormattedTenantSkill> {
    const response = await apiClient.post<
      ApiSuccessResponse<{ skill: FormattedTenantSkill }>
    >('/tenants/skills', payload);
    return response.data.data.skill;
  },

  async updateSkill(
    skillId: string,
    payload: UpdateTenantSkillPayload
  ): Promise<FormattedTenantSkill> {
    const response = await apiClient.patch<
      ApiSuccessResponse<{ skill: FormattedTenantSkill }>
    >(`/tenants/skills/${encodeURIComponent(skillId)}`, payload);
    return response.data.data.skill;
  },

  async deleteSkill(skillId: string): Promise<{ deleted: true }> {
    const response = await apiClient.delete<ApiSuccessResponse<{ deleted: true }>>(
      `/tenants/skills/${encodeURIComponent(skillId)}`
    );
    return response.data.data;
  }
};
