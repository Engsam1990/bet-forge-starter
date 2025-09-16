import { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { User, LogIn } from "lucide-react";
import AuthForm from "./AuthForm";

interface AnonymousUserProfileProps {
  onAuthSuccess: () => void;
}

export default function AnonymousUserProfile({ onAuthSuccess }: AnonymousUserProfileProps) {
  const [showAuthDialog, setShowAuthDialog] = useState(false);

  const handleAuthSuccess = () => {
    setShowAuthDialog(false);
    onAuthSuccess();
  };

  return (
    <Card className="w-80">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <User size={20} />
          Guest User
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-sm text-muted-foreground text-center py-4">
          Browse games and make selections freely. Login only required to place bets.
        </div>
        
        <Dialog open={showAuthDialog} onOpenChange={setShowAuthDialog}>
          <DialogTrigger asChild>
            <Button className="w-full">
              <LogIn size={16} className="mr-2" />
              Login / Sign Up
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <AuthForm onAuthSuccess={handleAuthSuccess} />
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}