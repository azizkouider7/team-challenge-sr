import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function Test() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Team Challenge</CardTitle>
      </CardHeader>

      <CardContent>
        <Button>Start Game</Button>
      </CardContent>
    </Card>
  );
}