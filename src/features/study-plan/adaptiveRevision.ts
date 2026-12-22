export interface StudyTargetReference {
  topic_id?: number | string | null;
  subTopic?: { topic_id?: number | string | null } | null;
}

export interface WeakTopicEvidence {
  topic_id: number | string;
  topic_name?: string;
  chapter_name?: string | null;
  course_name?: string | null;
  accuracy?: number;
  questions_attempted?: number;
}

/**
 * Match the task's curriculum topic to the server's evidence-qualified weak
 * topics. A subtopic target is matched through its parent topic, because
 * mastery is intentionally aggregated at topic level.
 */
export function findWeakTopicForTarget(
  target: StudyTargetReference | null | undefined,
  weakTopics: WeakTopicEvidence[],
): WeakTopicEvidence | null {
  const topicId = target?.topic_id ?? target?.subTopic?.topic_id;
  if (topicId == null || String(topicId).trim() === "") {
    return null;
  }

  return weakTopics.find((topic) => String(topic.topic_id) === String(topicId)) ?? null;
}
