import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { 
  User, 
  MessageCircle, 
  MapPin, 
  Calendar, 
  TrendingUp, 
  ExternalLink,
  UserPlus,
  Star,
  Clock,
  Hash,
  Trash2
} from "lucide-react";
import { formatTimeAgo } from "@/lib/utils";

interface VkContactWithDetails {
  id: string;
  vkUserId: number;
  firstName?: string;
  lastName?: string;
  screenName?: string;
  photo?: string;
  city?: string;
  country?: string;
  lastMessageDate?: string;
  messageCount: number;
  leadStatus: string;
  businessPotential?: string;
  estimatedOrderValue?: number;
  tags?: string[];
  notes?: string;
  lastSyncAt?: string;
  createdAt: string;
  updatedAt: string;
  wholesaleClientId?: string;
  messages: VkMessage[];
  client?: any;
}

interface VkMessage {
  id: string;
  vkMessageId: number;
  vkUserId: number;
  fromId: number;
  text: string;
  date: string;
  attachments?: any[];
  conversationMessageId?: number;
  isRead: boolean;
  isOutgoing: boolean;
  isImportant?: boolean;
  leadScore?: number;
  extractedData?: string;
  aiAnalysis?: string;
  createdAt: string;
}

interface VkContactModalProps {
  vkUserId: number | null;
  isOpen: boolean;
  onClose: () => void;
}

const getLeadBadgeColor = (leadStatus: string) => {
  switch (leadStatus) {
    case 'hot':
      return 'bg-red-500/20 text-red-400 border-red-500/30';
    case 'warm':
      return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
    case 'cold':
      return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
    case 'converted':
      return 'bg-green-500/20 text-green-400 border-green-500/30';
    default:
      return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
  }
};

const getPotentialBadgeColor = (potential: string) => {
  switch (potential) {
    case 'high':
      return 'bg-red-500/20 text-red-400 border-red-500/30';
    case 'medium':
      return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
    case 'low':
      return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    default:
      return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
  }
};

export default function VkContactModal({ vkUserId, isOpen, onClose }: VkContactModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isCreatingClient, setIsCreatingClient] = useState(false);

  const { data: contactDetails, isLoading } = useQuery<VkContactWithDetails>({
    queryKey: ['/api/vk/contacts', vkUserId],
    enabled: isOpen && vkUserId !== null,
  });

  const createClientMutation = useMutation({
    mutationFn: async () => {
      if (!contactDetails) throw new Error('No contact data');
      
      const response = await fetch('/api/vk/create-client', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          vkUserId: contactDetails.vkUserId,
          contactData: contactDetails 
        }),
      });
      
      if (!response.ok) throw new Error('Failed to create client');
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Клиент создан!",
        description: "Оптовый клиент успешно создан в CRM",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/vk/contacts', vkUserId] });
      queryClient.invalidateQueries({ queryKey: ['/api/clients'] });
    },
    onError: (error) => {
      toast({
        title: "Ошибка",
        description: "Не удалось создать клиента",
        variant: "destructive",
      });
    },
  });

  const deleteContactMutation = useMutation({
    mutationFn: async () => {
      if (!contactDetails) throw new Error('No contact data');
      
      const response = await fetch(`/api/vk/contacts/${contactDetails.vkUserId}`, {
        method: 'DELETE',
      });
      
      if (!response.ok) {
        throw new Error('Failed to delete contact');
      }
      
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Контакт удален",
        description: `Контакт ${data.deletedContact.firstName} ${data.deletedContact.lastName} успешно удален`,
      });
      
      // Invalidate and refetch VK contacts data
      queryClient.invalidateQueries({ queryKey: ['/api/vk/contacts'] });
      queryClient.invalidateQueries({ queryKey: ['/api/vk/messages'] });
      queryClient.invalidateQueries({ queryKey: ['/api/vk/stats'] });
      
      // Close modal after successful deletion
      onClose();
    },
    onError: (error) => {
      console.error('Delete error:', error);
      toast({
        title: "Ошибка удаления",
        description: "Не удалось удалить контакт. Попробуйте снова.",
        variant: "destructive",
      });
    },
  });

  const handleCreateClient = () => {
    setIsCreatingClient(true);
    createClientMutation.mutate();
  };

  const handleDeleteContact = () => {
    if (!contactDetails) return;
    
    const confirmDelete = window.confirm(
      `Вы уверены, что хотите удалить контакт ${contactDetails.firstName} ${contactDetails.lastName}? Это действие нельзя отменить.`
    );
    
    if (confirmDelete) {
      deleteContactMutation.mutate();
    }
  };

  const handleOpenVkProfile = () => {
    if (contactDetails?.vkUserId) {
      window.open(`https://vk.com/id${contactDetails.vkUserId}`, '_blank');
    }
  };

  if (!vkUserId || !isOpen) return null;

  if (isLoading) {
    return (
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-4xl bg-black/95 border-blue-500/30 max-h-[80vh]">
          <div className="flex items-center justify-center py-8">
            <div className="text-blue-400">Загрузка...</div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  if (!contactDetails) {
    return (
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-4xl bg-black/95 border-blue-500/30 max-h-[80vh]">
          <div className="flex items-center justify-center py-8">
            <div className="text-red-400">Контакт не найден</div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl bg-black/95 border-blue-500/30 max-h-[90vh] overflow-hidden">
        <DialogHeader className="space-y-4">
          <div className="flex items-start justify-between">
            <div className="flex items-center space-x-4">
              <Avatar className="h-12 w-12">
                <AvatarImage src={contactDetails.photo} />
                <AvatarFallback className="bg-blue-500/20 text-blue-300">
                  {contactDetails.firstName?.[0]}{contactDetails.lastName?.[0]}
                </AvatarFallback>
              </Avatar>
              <div>
                <DialogTitle className="text-xl text-blue-300 flex items-center space-x-2">
                  <span>
                    {contactDetails.firstName} {contactDetails.lastName}
                  </span>
                  {contactDetails.screenName && (
                    <span className="text-sm text-blue-400/70">
                      @{contactDetails.screenName}
                    </span>
                  )}
                </DialogTitle>
                <div className="flex items-center space-x-2 mt-1">
                  {contactDetails.city && (
                    <div className="flex items-center space-x-1 text-sm text-blue-400/70">
                      <MapPin className="h-3 w-3" />
                      <span>{contactDetails.city}, {contactDetails.country}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Badge className={getLeadBadgeColor(contactDetails.leadStatus)}>
                {contactDetails.leadStatus}
              </Badge>
              {contactDetails.businessPotential && (
                <Badge className={getPotentialBadgeColor(contactDetails.businessPotential)}>
                  {contactDetails.businessPotential}
                </Badge>
              )}
            </div>
          </div>
        </DialogHeader>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 overflow-hidden">
          {/* Contact Info */}
          <div className="lg:col-span-2 space-y-4">
            <div>
              <h3 className="text-lg font-medium text-blue-300 mb-3 flex items-center">
                <User className="h-5 w-5 mr-2" />
                Информация о контакте
              </h3>
              
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-blue-400/70">Сообщений</span>
                  <span className="text-sm text-blue-300">{contactDetails.messageCount}</span>
                </div>
                
                {contactDetails.estimatedOrderValue && (
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-blue-400/70">Потенциальная сумма</span>
                    <span className="text-sm text-green-400">
                      {contactDetails.estimatedOrderValue.toLocaleString()} ₽
                    </span>
                  </div>
                )}

                {contactDetails.lastMessageDate && (
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-blue-400/70">Последнее сообщение</span>
                    <span className="text-sm text-blue-300">
                      {formatTimeAgo(contactDetails.lastMessageDate)}
                    </span>
                  </div>
                )}

                {contactDetails.tags && contactDetails.tags.length > 0 && (
                  <div>
                    <span className="text-sm text-blue-400/70 mb-2 block">Теги</span>
                    <div className="flex flex-wrap gap-1">
                      {contactDetails.tags.map((tag, index) => (
                        <Badge key={index} variant="outline" className="text-xs bg-black/20 border-blue-500/30">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <Separator className="bg-blue-500/20" />

            {/* Actions */}
            <div className="space-y-3">
              <Button
                onClick={handleOpenVkProfile}
                variant="outline"
                className="w-full bg-black/20 border-blue-500/30 text-blue-300 hover:bg-blue-500/10"
              >
                <ExternalLink className="h-4 w-4 mr-2" />
                Открыть профиль VK
              </Button>

              <Button
                onClick={handleDeleteContact}
                disabled={deleteContactMutation.isPending}
                variant="outline"
                className="w-full bg-red-500/10 border-red-500/30 text-red-400 hover:bg-red-500/20 hover:border-red-500/50"
              >
                <Trash2 className="h-4 w-4 mr-2" />
                {deleteContactMutation.isPending ? 'Удаление...' : 'Удалить контакт'}
              </Button>

              {!contactDetails.client && !contactDetails.wholesaleClientId && (
                <Button
                  onClick={handleCreateClient}
                  disabled={createClientMutation.isPending}
                  className="w-full bg-green-600 hover:bg-green-700 text-white"
                >
                  <UserPlus className="h-4 w-4 mr-2" />
                  Создать клиента в CRM
                </Button>
              )}

              {contactDetails.client && (
                <div className="p-3 rounded-lg bg-green-500/10 border border-green-500/30">
                  <div className="flex items-center space-x-2">
                    <Star className="h-4 w-4 text-green-400" />
                    <span className="text-sm text-green-400">Уже клиент CRM</span>
                  </div>
                  <p className="text-xs text-green-300 mt-1">
                    {contactDetails.client.companyName}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Message History */}
          <div className="lg:col-span-3 flex flex-col">
            <h3 className="text-lg font-medium text-blue-300 mb-3 flex items-center">
              <MessageCircle className="h-5 w-5 mr-2" />
              История переписки ({contactDetails.messages.length})
            </h3>
            
            <ScrollArea className="flex-1 max-h-[60vh] min-h-80">
              {contactDetails.messages.length > 0 ? (
                <div className="space-y-3">
                  {contactDetails.messages
                    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                    .map((message) => (
                    <div 
                      key={message.id}
                      className={`p-3 rounded-lg border ${
                        message.isOutgoing 
                          ? 'bg-blue-500/10 border-blue-500/30 ml-8' 
                          : 'bg-black/20 border-gray-500/30 mr-8'
                      }`}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center space-x-2">
                          <span className={`text-xs font-medium ${
                            message.isOutgoing ? 'text-blue-400' : 'text-gray-300'
                          }`}>
                            {message.isOutgoing ? 'Исходящее' : 'Входящее'}
                          </span>
                          {message.isImportant && (
                            <Badge className="bg-red-500/20 text-red-400 border-red-500/30 text-xs">
                              Важное
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center space-x-2">
                          {message.leadScore && message.leadScore > 0 && (
                            <span className="text-xs text-yellow-400">
                              Оценка: {message.leadScore}/100
                            </span>
                          )}
                          <span className="text-xs text-gray-400">
                            {formatTimeAgo(message.date)}
                          </span>
                        </div>
                      </div>
                      
                      <p className="text-sm text-gray-300 mb-2">
                        {message.text}
                      </p>

                      {message.aiAnalysis && (
                        <div className="mt-2 p-2 rounded bg-black/30 border-l-2 border-orange-500/50">
                          <span className="text-xs text-orange-400 block mb-1">AI Анализ:</span>
                          <p className="text-xs text-orange-300">{message.aiAnalysis}</p>
                        </div>
                      )}
                      
                      <div className="flex items-center justify-between mt-2">
                        <div className="flex items-center space-x-2">
                          <Hash className="h-3 w-3 text-gray-500" />
                          <span className="text-xs text-gray-500">
                            ID: {message.vkMessageId}
                          </span>
                        </div>
                        <div className="flex items-center space-x-1">
                          <Clock className="h-3 w-3 text-gray-500" />
                          <span className="text-xs text-gray-500">
                            {new Date(message.date).toLocaleString('ru-RU')}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex items-center justify-center h-32">
                  <p className="text-sm text-gray-500">
                    Нет сообщений в истории
                  </p>
                </div>
              )}
            </ScrollArea>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}