import { searchSuggestions } from '@/lib/db/search.queries';
import { NextResponse } from 'next/server';
import { getCurrentUserID } from '@/lib/auth';

export const GET = async (request: Request) => {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get('q') ?? '';
  const suggestions = await searchSuggestions(query, (await getCurrentUserID()) ?? undefined);

  return NextResponse.json(suggestions);
};
