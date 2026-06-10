"use client";

import React, { useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Download, Upload, FileSpreadsheet, Loader2 } from "lucide-react";
import * as XLSX from "xlsx";
import { importTransactionsExcel, exportTransactionsToExcel } from "@/app/(dashboard)/dashboard/transactions/import-export-actions";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";

export function ImportExportTransactions() {
  const [isPending, startTransition] = useTransition();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDownloadTemplate = () => {
    const templateData = [
      {
        Date: "2026-06-10",
        Type: "INCOME",
        "Wallet Name": "BCA",
        "Category Name": "Salary",
        Amount: 10000000,
        Description: "June Salary",
      },
      {
        Date: "2026-06-11",
        Type: "EXPENSE",
        "Wallet Name": "Cash",
        "Category Name": "Food",
        Amount: 50000,
        Description: "Lunch",
      },
    ];

    const worksheet = XLSX.utils.json_to_sheet(templateData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Transactions");
    XLSX.writeFile(workbook, "Xarela_Transaction_Template.xlsx");
  };

  const handleExport = async () => {
    startTransition(async () => {
      try {
        const res = await exportTransactionsToExcel();
        if (res.success && res.data) {
          if (res.data.length === 0) {
            alert("No transactions to export.");
            return;
          }
          const worksheet = XLSX.utils.json_to_sheet(res.data);
          const workbook = XLSX.utils.book_new();
          XLSX.utils.book_append_sheet(workbook, worksheet, "Transactions");
          XLSX.writeFile(workbook, "Xarela_Transactions_Export.xlsx");
        } else {
          alert(`Export failed: ${res.error?.message}`);
        }
      } catch (e) {
        console.error(e);
        alert("Failed to export.");
      }
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    startTransition(async () => {
      try {
        const formData = new FormData();
        formData.append("file", file);

        const res = await importTransactionsExcel(formData);
        if (res.success) {
          alert(`Successfully imported ${res.data?.count} transactions.`);
        } else {
          alert(`Import failed: ${res.error?.message}`);
        }
      } catch (e) {
        console.error(e);
        alert("Failed to import transactions.");
      } finally {
        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }
      }
    });
  };

  return (
    <div className="flex items-center">
      <input
        type="file"
        accept=".xlsx, .xls, .csv"
        className="hidden"
        ref={fileInputRef}
        onChange={handleFileChange}
      />

      <DropdownMenu>
        <DropdownMenuTrigger render={
          <Button variant="outline" className="border-white/10 text-zinc-300 hover:text-white bg-zinc-900/50 hidden md:flex" disabled={isPending}>
            {isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <FileSpreadsheet className="h-4 w-4 mr-2" />}
            Excel
          </Button>
        } />
        <DropdownMenuContent align="end" className="w-56 bg-zinc-950 border-white/10">
          <DropdownMenuItem onClick={handleDownloadTemplate} className="cursor-pointer text-zinc-300 focus:text-white focus:bg-white/10">
            <Download className="mr-2 h-4 w-4" />
            <span>Download Template</span>
          </DropdownMenuItem>
          <DropdownMenuSeparator className="bg-white/10" />
          <DropdownMenuItem onClick={() => fileInputRef.current?.click()} className="cursor-pointer text-zinc-300 focus:text-white focus:bg-white/10">
            <Upload className="mr-2 h-4 w-4" />
            <span>Import from Excel</span>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={handleExport} className="cursor-pointer text-zinc-300 focus:text-white focus:bg-white/10">
            <Download className="mr-2 h-4 w-4" />
            <span>Export to Excel</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Mobile view - just icon button */}
      <Button 
        variant="outline" 
        size="icon" 
        className="md:hidden border-white/10 text-zinc-300 hover:text-white bg-zinc-900/50 ml-2"
        disabled={isPending}
        onClick={() => fileInputRef.current?.click()}
      >
        {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
      </Button>
    </div>
  );
}
