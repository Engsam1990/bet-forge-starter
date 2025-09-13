import { useEffect, useState } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { User, LogOut, DollarSign, History } from "lucide-react";

interface UserProfileProps {
  userId: string;
  onSignOut: () => void;
  onShowBetHistory: () => void;
}

interface UserData {
  id: string;
  email: string;
  balance: number;
}

export default function UserProfile({ userId, onSignOut, onShowBetHistory }: UserProfileProps) {
  const [userData, setUserData] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    fetchUserData();
  }, [userId]);

  const fetchUserData = async () => {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('id, email, balance')
        .eq('id', userId)
        .single();

      if (error) throw error;
      setUserData(data);
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to load user profile",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      onSignOut();
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to sign out",
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return (
      <Card className="w-80">
        <CardContent className="p-6">
          <div>Loading profile...</div>
        </CardContent>
      </Card>
    );
  }

  if (!userData) {
    return (
      <Card className="w-80">
        <CardContent className="p-6">
          <div>Profile not found</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-80">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <User size={20} />
          Profile
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <div className="text-sm text-muted-foreground">Email</div>
          <div className="font-medium">{userData.email}</div>
        </div>
        
        <div className="space-y-2">
          <div className="text-sm text-muted-foreground">Balance</div>
          <div className="flex items-center gap-2">
            <DollarSign size={16} className="text-green-600" />
            <span className="font-bold text-lg">${userData.balance.toFixed(2)}</span>
          </div>
        </div>

        <div className="space-y-2">
          <Button 
            variant="outline" 
            className="w-full" 
            onClick={onShowBetHistory}
          >
            <History size={16} className="mr-2" />
            Bet History
          </Button>
          
          <Button 
            variant="ghost" 
            className="w-full" 
            onClick={handleSignOut}
          >
            <LogOut size={16} className="mr-2" />
            Sign Out
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}