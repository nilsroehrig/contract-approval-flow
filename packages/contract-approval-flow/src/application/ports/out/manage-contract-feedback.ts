import type { Feedback } from '../../domain/feedback';

export type FeedbackInsert = Omit<Feedback, 'id'>;

export type PortForManagingContractFeedback = {
	create(feedback: FeedbackInsert): Promise<void>;
};
