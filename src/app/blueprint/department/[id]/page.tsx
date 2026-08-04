"use client";

import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { apiClient } from '@shared/lib/apiClient';
import Loader from '@shared/components/Loader';
import { BookOpen, AlertTriangle } from 'lucide-react';

export default function DepartmentBlueprintPage() {
  const params = useParams();
  const id = params.id as string;
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchBlueprints = async () => {
      try {
        setLoading(true);
        setError(null);
        console.log(`Fetching blueprint for department ID: ${id}`);
        
        const res = await apiClient.blueprint.getDepartmentBlueprints(id);
        console.log('API Response:', res);
        
        if (res && res.data) {
          setData(res.data);
        } else {
          setError('No blueprint data found for this department.');
        }
      } catch (err: any) {
        console.error('API Error:', err);
        setError(err.message || 'Failed to load blueprints');
      } finally {
        setLoading(false);
      }
    };
    if (id) fetchBlueprints();
  }, [id]);

  if (loading) return <div className="flex justify-center p-20"><Loader /></div>;
  
  if (error) return (
    <div className="p-20 text-center">
      <AlertTriangle className="w-12 h-12 text-red-500 mx-auto mb-4" />
      <h2 className="text-xl font-bold text-gray-900">Error loading blueprints</h2>
      <p className="text-gray-600">{error}</p>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold mb-8">Department Blueprint</h1>
      <pre className="bg-gray-100 p-4 rounded-lg overflow-x-auto text-xs">
        {JSON.stringify(data, null, 2)}
      </pre>
    </div>
  );
}
